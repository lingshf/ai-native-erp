import { availableParallelism } from "node:os";
import { channel } from "node:diagnostics_channel";
import { Worker } from "node:worker_threads";
import {
  applicationLanes,
  StorageError,
  type ApplicationExecutor,
  type ApplicationServices,
  type ExecutionLane,
  type ServiceName,
  type MethodName,
  type ServiceMethod,
} from "@erp/core/application";
import {
  restoreWorkerError,
  type WorkerReply,
  type WorkRequest,
  type SchedulerEvent,
} from "./protocol.ts";

interface Job {
  readonly request: WorkRequest;
  readonly lane: ExecutionLane;
  readonly resolve: (value: unknown) => void;
  readonly reject: (error: unknown) => void;
}
interface Slot {
  readonly index: number;
  readonly writer: boolean;
  worker: Worker | undefined;
  state: "starting" | "idle" | "busy" | "failed" | "closing";
  job: Job | undefined;
  ready: Promise<void>;
  acknowledgeFailure: boolean;
}
export interface ExecutorOptions {
  readonly filename: string;
  readonly readers?: number;
  /** Shared test-only SQLite gate, never accepted from HTTP or environment. */
  readonly testGate?: SharedArrayBuffer;
}
const telemetry = channel("erp.sqlite.scheduler");
export function defaultReadWorkers(): number {
  return Math.max(2, Math.min(3, availableParallelism() - 1));
}
export class SqliteExecutor implements ApplicationExecutor {
  private readonly options: ExecutorOptions;
  private readonly slots: Slot[] = [];
  private readonly queue: Job[] = [];
  readonly readers: number;
  private sequence = 0;
  private closing = false;
  private drained: (() => void) | undefined;
  private closingPromise: Promise<void> | undefined;
  private constructor(options: ExecutorOptions) {
    this.options = options;
    this.readers = options.readers ?? defaultReadWorkers();
    if (!Number.isInteger(this.readers) || this.readers < 2 || this.readers > 32)
      throw new StorageError("INVALID_INPUT");
  }
  static async create(options: ExecutorOptions): Promise<SqliteExecutor> {
    const executor = new SqliteExecutor(options);
    // FLAKE-11 (D930): the writer (which verifies the schema) and the readers load together;
    // no job is scheduled before every worker is ready, so readers never see an unverified file.
    // A worker constructor that throws synchronously must not stop the other slots from
    // starting, or a started worker would be left out of the cleanup below.
    const slots = [true, ...Array<boolean>(executor.readers).fill(false)];
    const started = await Promise.allSettled(slots.map(async (writer) => executor.addSlot(writer)));
    const failure = started.find((result) => result.status === "rejected");
    if (!failure) return executor;
    // close() settles every slot before it reports; the startup error is the one to rethrow.
    await executor.close().catch(() => {});
    throw failure.reason;
  }
  private emit(event: SchedulerEvent["event"], job: Job | undefined, slot: Slot) {
    telemetry.publish({
      event,
      id: job?.request.id ?? 0,
      lane: job?.lane ?? (slot.writer ? "write" : "light"),
      workerId: slot.index,
      readers: this.readers,
      runningHeavy: this.slots.filter((item) => item.job?.lane === "heavy").length,
      queuedHeavy: this.queue.filter((item) => item.lane === "heavy").length,
    } satisfies SchedulerEvent);
  }
  private addSlot(writer: boolean): Promise<void> {
    const slot: Slot = {
      index: this.slots.length,
      writer,
      worker: undefined,
      state: "starting",
      job: undefined,
      ready: Promise.resolve(),
      acknowledgeFailure: false,
    };
    this.slots.push(slot);
    return this.start(slot);
  }
  private start(slot: Slot): Promise<void> {
    slot.state = "starting";
    const worker = new Worker(new URL("./entry.ts", import.meta.url), {
      workerData: {
        filename: this.options.filename,
        writer: slot.writer,
        ...(this.options.testGate ? { testGate: this.options.testGate } : {}),
      },
      // Node executes erasable TS directly; do not inherit main-thread preload/loader hooks.
      execArgv: [],
    });
    slot.worker = worker;
    slot.ready = new Promise<void>((resolve, reject) => {
      let initialized = false;
      const failed = () => {
        if (slot.worker !== worker || slot.state === "failed" || slot.state === "closing") return;
        const job = slot.job;
        slot.state = "failed";
        slot.job = undefined;
        slot.acknowledgeFailure = !job;
        job?.reject(new StorageError("STORAGE_FAILURE"));
        reject(new StorageError("STORAGE_FAILURE"));
        void worker.terminate();
        if (initialized) console.error(JSON.stringify({ errorType: "SqliteWorkerFailure" }));
        this.failQueued(slot.writer);
      };
      worker.on("error", failed);
      worker.on("exit", failed);
      worker.on("message", (reply: WorkerReply) => {
        if (slot.worker !== worker) return;
        if (reply.type === "ready") {
          initialized = true;
          slot.state = "idle";
          this.emit("ready", undefined, slot);
          resolve();
          this.schedule();
        } else if (reply.type === "startup-error") {
          if (initialized && !slot.writer) this.replace(slot, worker);
          else failed();
        } else if (reply.type === "result" || reply.type === "error") {
          const job = slot.job;
          if (!job || job.request.id !== reply.id) {
            failed();
            return;
          }
          slot.job = undefined;
          slot.state = "idle";
          this.emit("finish", job, slot);
          if (reply.type === "result") job.resolve(reply.value);
          else job.reject(restoreWorkerError(reply.error));
          this.schedule();
        }
      });
    });
    return slot.ready;
  }
  /**
   * FLAKE-14 (D952): a ready reader whose services failed to load fails only its own request;
   * queued reads stay for the healthy readers while a fresh worker takes over the slot. During
   * close the slot is not restarted; once no reader is left, the queued reads fail so close ends.
   */
  private replace(slot: Slot, worker: Worker) {
    const job = slot.job;
    slot.job = undefined;
    job?.reject(new StorageError("STORAGE_FAILURE"));
    void worker.terminate();
    if (!this.closing) void this.start(slot).catch(() => this.failQueued(slot.writer));
    else {
      slot.state = "failed";
      if (this.slots.every((item) => item.writer || item.state === "failed"))
        this.failQueued(false);
    }
    this.schedule();
  }
  execute<S extends ServiceName, M extends MethodName<S>>(
    service: S,
    method: M,
    args: ServiceMethod<S, M>["args"],
  ): Promise<ServiceMethod<S, M>["result"]> {
    return this.enqueue(service, method, args) as Promise<ServiceMethod<S, M>["result"]>;
  }
  private enqueue(
    service: ServiceName,
    method: string,
    args: readonly unknown[],
  ): Promise<unknown> {
    if (this.closing) return Promise.reject(new StorageError("CLOSED"));
    const lanes = applicationLanes[service];
    if (!Object.hasOwn(lanes, method)) return Promise.reject(new StorageError("INVALID_INPUT"));
    const lane: ExecutionLane = Reflect.get(lanes, method);
    const failed = this.slots.filter(
      (slot) => slot.state === "failed" && slot.writer === (lane === "write"),
    );
    let acknowledge = false;
    for (const slot of failed) {
      acknowledge ||= slot.acknowledgeFailure;
      slot.acknowledgeFailure = false;
      void this.start(slot).catch(() => this.failQueued(slot.writer));
    }
    if (acknowledge) return Promise.reject(new StorageError("STORAGE_FAILURE"));
    return new Promise((resolve, reject) => {
      const job: Job = {
        request: { type: "execute", id: ++this.sequence, service, method, args },
        lane,
        resolve,
        reject,
      };
      this.queue.push(job);
      const slot = this.slots.find((item) => item.writer === (lane === "write"));
      if (slot) this.emit("queued", job, slot);
      this.schedule();
    });
  }
  private failQueued(writer: boolean) {
    for (let index = this.queue.length - 1; index >= 0; index--) {
      if ((this.queue[index]?.lane === "write") === writer) {
        this.queue.splice(index, 1)[0]?.reject(new StorageError("STORAGE_FAILURE"));
      }
    }
    this.schedule();
  }
  private schedule() {
    for (const slot of this.slots) {
      if (slot.state !== "idle") continue;
      const heavy = this.slots.filter((item) => item.job?.lane === "heavy").length;
      const index = this.queue.findIndex((job) =>
        slot.writer
          ? job.lane === "write"
          : job.lane === "light" || (job.lane === "heavy" && heavy < this.readers - 1),
      );
      if (index < 0) continue;
      const job = this.queue.splice(index, 1)[0];
      if (!job) continue;
      slot.job = job;
      slot.state = "busy";
      this.emit("start", job, slot);
      try {
        if (!slot.worker) throw new StorageError("STORAGE_FAILURE");
        slot.worker.postMessage(job.request);
      } catch {
        slot.job = undefined;
        slot.state = "failed";
        job.reject(new StorageError("STORAGE_FAILURE"));
        void slot.worker?.terminate();
        this.failQueued(slot.writer);
      }
    }
    if (!this.queue.length && this.slots.every((slot) => !slot.job)) this.drained?.();
  }
  services(): ApplicationServices {
    const bind =
      <S extends ServiceName, M extends MethodName<S>>(service: S, method: M) =>
      (...args: ServiceMethod<S, M>["args"]) =>
        this.execute(service, method, args);
    return {
      trade: {
        list: bind("trade", "list"),
        get: bind("trade", "get"),
        save: bind("trade", "save"),
      },
      tradeDocs: {
        report: bind("tradeDocs", "report"),
        reconciliation: bind("tradeDocs", "reconciliation"),
        itemDetail: bind("tradeDocs", "itemDetail"),
        previewAction: bind("tradeDocs", "previewAction"),
        confirmAction: bind("tradeDocs", "confirmAction"),
        actions: bind("tradeDocs", "actions"),
        previewSettlement: bind("tradeDocs", "previewSettlement"),
        confirmSettlement: bind("tradeDocs", "confirmSettlement"),
        createOrder: bind("tradeDocs", "createOrder"),
        order: bind("tradeDocs", "order"),
        orderInvoicing: bind("tradeDocs", "orderInvoicing"),
        listOrders: bind("tradeDocs", "listOrders"),
        previewOrder: bind("tradeDocs", "previewOrder"),
        preview: bind("tradeDocs", "preview"),
        confirm: bind("tradeDocs", "confirm"),
        list: bind("tradeDocs", "list"),
        detail: bind("tradeDocs", "detail"),
        openItems: bind("tradeDocs", "openItems"),
      },
      tradeQuotes: {
        createQuote: bind("tradeQuotes", "createQuote"),
        quote: bind("tradeQuotes", "quote"),
        listQuotes: bind("tradeQuotes", "listQuotes"),
        previewQuote: bind("tradeQuotes", "previewQuote"),
        convertQuote: bind("tradeQuotes", "convertQuote"),
        currentBusinessDay: bind("tradeQuotes", "currentBusinessDay"),
      },
      inventory: {
        balances: bind("inventory", "balances"),
        balance: bind("inventory", "balance"),
        movements: bind("inventory", "movements"),
        layers: bind("inventory", "layers"),
      },
      inventoryCounts: {
        submit: bind("inventoryCounts", "submit"),
        previewApprove: bind("inventoryCounts", "previewApprove"),
        approve: bind("inventoryCounts", "approve"),
        reject: bind("inventoryCounts", "reject"),
        previewCancel: bind("inventoryCounts", "previewCancel"),
        cancel: bind("inventoryCounts", "cancel"),
        list: bind("inventoryCounts", "list"),
        detail: bind("inventoryCounts", "detail"),
        lines: bind("inventoryCounts", "lines"),
        previewDraft: bind("inventoryCounts", "previewDraft"),
      },
      fx: {
        currencies: bind("fx", "currencies"),
        currency: bind("fx", "currency"),
        registerCurrency: bind("fx", "registerCurrency"),
        deactivateCurrency: bind("fx", "deactivateCurrency"),
        rates: bind("fx", "rates"),
        addRate: bind("fx", "addRate"),
        effectiveRate: bind("fx", "effectiveRate"),
        registerAccountCurrency: bind("fx", "registerAccountCurrency"),
        accountCurrencies: bind("fx", "accountCurrencies"),
        settings: bind("fx", "settings"),
        effectiveSettings: bind("fx", "effectiveSettings"),
        saveSettings: bind("fx", "saveSettings"),
      },
      masterData: {
        initialize: bind("masterData", "initialize"),
        createCompany: bind("masterData", "createCompany"),
        companies: bind("masterData", "companies"),
        accounts: bind("masterData", "accounts"),
        account: bind("masterData", "account"),
        saveAccount: bind("masterData", "saveAccount"),
        periods: bind("masterData", "periods"),
        setPeriod: bind("masterData", "setPeriod"),
      },
      dimensions: {
        list: bind("dimensions", "list"),
        catalog: bind("dimensions", "catalog"),
        save: bind("dimensions", "save"),
      },
      journals: {
        list: bind("journals", "list"),
        draft: bind("journals", "draft"),
        entry: bind("journals", "entry"),
        save: bind("journals", "save"),
        saveDraft: bind("journals", "saveDraft"),
        remove: bind("journals", "remove"),
        preview: bind("journals", "preview"),
        confirm: bind("journals", "confirm"),
      },
      events: {
        masters: bind("events", "masters"),
        saveMaster: bind("events", "saveMaster"),
        rules: bind("events", "rules"),
        saveRule: bind("events", "saveRule"),
        preview: bind("events", "preview"),
        detail: bind("events", "detail"),
        list: bind("events", "list"),
        confirm: bind("events", "confirm"),
        enqueue: bind("events", "enqueue"),
        queue: bind("events", "queue"),
        transferPreview: bind("events", "transferPreview"),
        transfer: bind("events", "transfer"),
        withdraw: bind("events", "withdraw"),
        openItems: bind("events", "openItems"),
      },
      reports: {
        report: bind("reports", "report"),
        reconciliation: bind("reports", "reconciliation"),
        ledger: bind("reports", "ledger"),
      },
      managementAccounting: { actuals: bind("managementAccounting", "actuals") },
      segments: { read: bind("segments", "read"), allocate: bind("segments", "allocate") },
      insights: { read: bind("insights", "read") },
      budgets: {
        budget: bind("budgets", "budget"),
        saveBudget: bind("budgets", "saveBudget"),
        budgetActual: bind("budgets", "budgetActual"),
      },
      variance: { calculate: bind("variance", "calculate") },
      closing: {
        preview: bind("closing", "preview"),
        confirm: bind("closing", "confirm"),
        openNext: bind("closing", "openNext"),
        checklist: bind("closing", "checklist"),
      },
      aiContext: {
        draft: bind("aiContext", "draft"),
        explain: bind("aiContext", "explain"),
        intent: bind("aiContext", "intent"),
        interpret: bind("aiContext", "interpret"),
        budgetDraft: bind("aiContext", "budgetDraft"),
        settlementMatch: bind("aiContext", "settlementMatch"),
        intentTaxCodes: bind("aiContext", "intentTaxCodes"),
      },
      textbook: {
        catalogue: bind("textbook", "catalogue"),
        create: bind("textbook", "create"),
        postSamples: bind("textbook", "postSamples"),
      },
      cashForecast: { cashForecast: bind("cashForecast", "cashForecast") },
      tax: {
        settings: bind("tax", "settings"),
        saveSettings: bind("tax", "saveSettings"),
        position: bind("tax", "position"),
        events: bind("tax", "events"),
        reconciliation: bind("tax", "reconciliation"),
        previewStatement: bind("tax", "previewStatement"),
        confirmStatement: bind("tax", "confirmStatement"),
        previewPayment: bind("tax", "previewPayment"),
        confirmPayment: bind("tax", "confirmPayment"),
        previewCancel: bind("tax", "previewCancel"),
        confirmCancel: bind("tax", "confirmCancel"),
      },
      fxRevaluation: {
        preview: bind("fxRevaluation", "preview"),
        confirm: bind("fxRevaluation", "confirm"),
        previewCancel: bind("fxRevaluation", "previewCancel"),
        confirmCancel: bind("fxRevaluation", "confirmCancel"),
        runs: bind("fxRevaluation", "runs"),
        lines: bind("fxRevaluation", "lines"),
      },
      costingPosting: {
        preview: bind("costingPosting", "preview"),
        confirm: bind("costingPosting", "confirm"),
        runs: bind("costingPosting", "runs"),
        run: bind("costingPosting", "run"),
        previewReversal: bind("costingPosting", "previewReversal"),
        confirmReversal: bind("costingPosting", "confirmReversal"),
      },
      bankStatement: {
        accounts: bind("bankStatement", "accounts"),
        register: bind("bankStatement", "register"),
        preview: bind("bankStatement", "preview"),
        confirm: bind("bankStatement", "confirm"),
        statements: bind("bankStatement", "statements"),
        statement: bind("bankStatement", "statement"),
        void: bind("bankStatement", "void"),
        autoMatch: bind("bankStatement", "autoMatch"),
        candidates: bind("bankStatement", "candidates"),
        match: bind("bankStatement", "match"),
        unmatch: bind("bankStatement", "unmatch"),
        reconciliation: bind("bankStatement", "reconciliation"),
        adjustmentPreview: bind("bankStatement", "adjustmentPreview"),
        adjust: bind("bankStatement", "adjust"),
        reverse: bind("bankStatement", "reverse"),
        complete: bind("bankStatement", "complete"),
        reopen: bind("bankStatement", "reopen"),
      },
      deferralSchedule: {
        preview: bind("deferralSchedule", "preview"),
        create: bind("deferralSchedule", "create"),
        schedules: bind("deferralSchedule", "schedules"),
        schedule: bind("deferralSchedule", "schedule"),
        post: bind("deferralSchedule", "post"),
        reverse: bind("deferralSchedule", "reverse"),
      },
      accrual: {
        preview: bind("accrual", "preview"),
        create: bind("accrual", "create"),
        accruals: bind("accrual", "accruals"),
        accrual: bind("accrual", "accrual"),
        settlePreview: bind("accrual", "settlePreview"),
        settle: bind("accrual", "settle"),
      },
    };
  }
  /** Lifecycle fault injection without a production route or command. */
  async terminateWriterForTest(): Promise<void> {
    const writer = this.slots.find((slot) => slot.writer)?.worker;
    if (!writer) throw new StorageError("STORAGE_FAILURE");
    await writer.terminate();
  }
  close(): Promise<void> {
    this.closingPromise ??= this.shutdown();
    return this.closingPromise;
  }
  private async shutdown(): Promise<void> {
    this.closing = true;
    if (this.queue.length || this.slots.some((slot) => slot.job))
      await new Promise<void>((resolve) => {
        this.drained = resolve;
      });
    // Every slot is closed before any failure is reported, so no worker outlives close().
    const closed = await Promise.allSettled(this.slots.map((slot) => this.closeSlot(slot)));
    const failure = closed.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
  }
  private async closeSlot(slot: Slot): Promise<void> {
    await slot.ready.catch(() => {});
    const worker = slot.worker;
    if (!worker || worker.threadId === -1) return;
    if (slot.state === "failed") {
      await worker.terminate();
      return;
    }
    slot.state = "closing";
    await new Promise<void>((resolve, reject) => {
      worker.once("exit", (code) =>
        code === 0 ? resolve() : reject(new StorageError("STORAGE_FAILURE")),
      );
      worker.postMessage({ type: "close" });
    });
  }
}

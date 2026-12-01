// INV-03/INV-04: the real-SQLite inventory ledger shared by the receipt and issue tests — the
// trade template plus an INVENTORY account, stock products BOLT / NUT and 50 % deductible VAT,
// fixed ids, raw inventory rows, cancellation, account rebinding, repository call counts and a
// confirm whose audit write fails.
import type { UUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, afterEach, beforeAll, beforeEach, expect } from "vitest";
import {
  InventoryCountService,
  type InventoryCountStore,
  type SubmitInventoryCount,
} from "@erp/core/application/inventory-counts";
import {
  JournalService,
  MasterDataService,
  type MasterDataRepository,
  TradeDocumentService,
  TradeMasterService,
} from "@erp/core/application";
import type {
  AccountInput,
  TradeInvoiceCommand,
  TradeInvoiceLineInput,
  TradeWrite,
} from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { createApi } from "../../src/http/index.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";
import {
  configBase,
  configWindow,
  invoice,
  line,
  seedTradeTemplate,
  type TradeLedger,
  tradeSteps,
  withReadonly,
} from "./trade-ledger.ts";

export const INVENTORY_ACCOUNT = "1310";
const stockProduct = (code: string, inventoryAccount = INVENTORY_ACCOUNT): TradeWrite => ({
  ...configBase,
  kind: "tradeProduct",
  code,
  data: {
    ...configWindow,
    type: "stock",
    expenseAccount: null,
    revenueAccount: "4000",
    inventoryAccount,
    cogsAccount: "5000",
    shrinkageAccount: "5000",
    overageAccount: "4000",
    allowedTaxCodes: ["VAT"],
    defaultDimensions: {},
  },
});

const inventoryAccount = (code: string): AccountInput => ({
  code,
  name: `Inventory ${code}`,
  category: "ASSET" as const,
  reportGroup: "inventory",
  controlModule: "INVENTORY" as const,
  purpose: "control" as const,
  normalSide: "DEBIT" as const,
  contraOf: null,
  active: true,
  manualAllowed: false,
});

/** The trade template plus the INVENTORY account, stock products BOLT / NUT and 50 % VAT. */
export async function seedInventoryTemplate(filename: string, deductiblePercent = "50") {
  await seedTradeTemplate(filename);
  const seedStore = createMasterDataStore({ filename });
  try {
    await new MasterDataService(seedStore).saveAccount(
      "DEFAULT",
      inventoryAccount(INVENTORY_ACCOUNT),
      0,
    );
    const trade = new TradeMasterService(seedStore);
    for (const code of ["BOLT", "NUT"]) await trade.save(stockProduct(code));
    const vat = await trade.get("DEFAULT", "taxCode", "VAT");
    if (vat.kind !== "taxCode") throw new Error("Missing VAT");
    await trade.save({
      ...configBase,
      kind: "taxCode",
      code: "VAT",
      expectedRevision: vat.revision,
      data: { ...vat.data, deductiblePercent },
    });
  } finally {
    await seedStore.close();
  }
  // Fold the WAL into the file so per-test copies of the template see the extra seed.
  const raw = new Database(filename);
  try {
    raw.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    raw.close();
  }
}

/** A fixed version-4 uuid per number: documents, actions and idempotency keys. */
export const fixedId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const stockLine = (lineId: string, product: string, quantity: string, unitPrice: string) =>
  line({ lineId, product, quantity, unitPrice });
/** An invoice dated `day` throughout; AP from V1 unless `changes` says otherwise. */
export const invoiceOnDay = (
  n: number,
  day: string,
  lines: TradeInvoiceLineInput[],
  changes: Partial<TradeInvoiceCommand> = {},
): TradeInvoiceCommand =>
  invoice({
    documentId: fixedId(n),
    externalInvoice: `INV-${n}`,
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    lines,
    ...changes,
  });
/** Each document's idempotency key: its id with the first digit changed. */
/** The idempotency key of a fixed-id command: its document id with the first digit set to 1. */
export const keyOf = (command: TradeInvoiceCommand) => `1${command.documentId.slice(1)}` as UUID;
export const inventoryRejection = (reason: string, path: string, params: object = {}) =>
  expect.objectContaining({ reason, params, issue: expect.objectContaining({ path }) });

/** The test's ledger on a fresh copy of the seeded template, with its open store. */
export interface InventoryTestLedger {
  readonly ledger: TradeLedger;
  store: ReturnType<typeof createMasterDataStore>;
}

/** Registers the vitest hooks that give every test its own copy of the inventory template. */
export function useInventoryLedger(
  prefix: string,
  seed: (filename: string) => Promise<void> = seedInventoryTemplate,
): InventoryTestLedger {
  let templateDirectory: string, template: string, directory: string;
  const ledger = {} as { -readonly [K in keyof TradeLedger]: TradeLedger[K] };
  const env = { ledger } as InventoryTestLedger;
  beforeAll(async () => {
    templateDirectory = await mkdtemp(join(tmpdir(), `${prefix}-template-`));
    template = join(templateDirectory, "template.sqlite");
    await seed(template);
  });
  afterAll(async () => {
    if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
  });
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), `${prefix}-`));
    const filename = join(directory, "ledger.sqlite");
    await copyFile(template, filename);
    env.store = createMasterDataStore({ filename });
    const journals = new JournalService(env.store, journalTools);
    Object.assign(ledger, {
      filename,
      journals,
      service: new TradeDocumentService(env.store, journals, journalTools),
    });
  });
  afterEach(async () => {
    await env.store?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  return env;
}

/** Posting, cancellation, raw rows and failure injection on the test's ledger. */
export function inventorySteps(env: InventoryTestLedger) {
  const { ledger } = env;
  const steps = tradeSteps(ledger);
  const postFixed = (command: TradeInvoiceCommand) => steps.post(command, keyOf(command));
  async function cancelCommand(itemId: string, actionNo: number, day: string) {
    return {
      company: "DEFAULT",
      actionId: fixedId(actionNo),
      accountingDate: day,
      documentDate: day,
      taxDate: day,
      kind: "cancel" as const,
      itemId,
      revision: (await steps.current(itemId)).revision,
      relatedRevision: null,
      reason: "Fictional cancellation",
    };
  }
  async function cancelOn(itemId: string, actionNo: number, day: string) {
    const command = await cancelCommand(itemId, actionNo, day);
    const preview = await ledger.service.previewAction(command);
    return ledger.service.confirmAction({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: fixedId(actionNo + 5000),
      confirmation: "POST",
    });
  }
  const inventoryRows = () =>
    withReadonly(ledger.filename, (raw) => ({
      movements: raw
        .prepare(
          "SELECT kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,reverses_sequence FROM inventory_movements ORDER BY sequence",
        )
        .all(),
      layers: raw
        .prepare(
          "SELECT product_id,inventory_account,original_quantity_micros,original_cost_minor,remaining_quantity_micros,remaining_cost_minor FROM inventory_layers ORDER BY sequence",
        )
        .all(),
    }));
  const consumptionRows = () =>
    withReadonly(ledger.filename, (raw) =>
      raw
        .prepare(
          "SELECT movement_sequence,layer_sequence,inventory_account,quantity_micros,cost_minor FROM inventory_consumptions ORDER BY movement_sequence,layer_sequence",
        )
        .all(),
    );
  const foreignKeyProblems = () =>
    withReadonly(ledger.filename, (raw) => raw.prepare("PRAGMA foreign_key_check").all());
  /** Everything a refused or rolled-back write must leave unchanged. */
  const snapshot = async () => ({
    counts: steps.counts(),
    rows: await inventoryRows(),
    consumptions: await consumptionRows(),
  });
  /** Runs `write` on a service whose repository is wrapped by `wrap`, then restores the service. */
  async function withRepository<T>(
    wrap: (repo: MasterDataRepository) => MasterDataRepository,
    write: () => Promise<T>,
  ): Promise<T> {
    const wrapped =
      <R>(work: (repo: MasterDataRepository) => Promise<R>) =>
      (repo: MasterDataRepository) =>
        work(wrap(repo));
    const working = ledger.service;
    ledger.service = new TradeDocumentService(
      {
        read: (work) => env.store.read(wrapped(work)),
        write: (work) => env.store.write(wrapped(work)),
      },
      ledger.journals,
      journalTools,
    );
    try {
      return await write();
    } finally {
      ledger.service = working;
    }
  }
  /** Runs `write` with every audit write failing: the store rolls the transaction back. */
  async function withFailingAudit(write: () => Promise<unknown>) {
    const failing = (repo: MasterDataRepository) =>
      new Proxy(repo, {
        get(target, key, receiver) {
          if (key === "businessAudit") return () => Promise.reject(new Error("audit down"));
          return Reflect.get(target, key, receiver);
        },
      });
    await withRepository(failing, () =>
      expect(write()).rejects.toMatchObject({ name: "StorageError" }),
    );
  }
  /** How often `write` called each of the repository `methods`, across preview and confirm. */
  async function countedCalls(methods: readonly string[], write: () => Promise<unknown>) {
    const counts = Object.fromEntries(methods.map((method) => [method, 0]));
    const counting = (repo: MasterDataRepository) =>
      new Proxy(repo, {
        get(target, key, receiver) {
          const value = Reflect.get(target, key, receiver);
          if (typeof key !== "string" || !(key in counts)) return value;
          return (...args: unknown[]) => {
            counts[key] += 1;
            return value.apply(target, args);
          };
        },
      });
    await withRepository(counting, write);
    return counts;
  }
  /** D655: opens INVENTORY control `account` and rebinds `product` to it for later receipts. */
  async function rebindInventory(product: string, account: string) {
    await new MasterDataService(env.store).saveAccount("DEFAULT", inventoryAccount(account), 0);
    const trade = new TradeMasterService(env.store);
    const { revision } = await trade.get("DEFAULT", "tradeProduct", product);
    await trade.save({ ...stockProduct(product, account), expectedRevision: revision });
  }
  /** Runs `requests` against the production worker executor and HTTP API on the ledger file. */
  async function overHttp(
    requests: (postJson: (url: string, payload: object) => Promise<HttpReply>) => Promise<void>,
  ) {
    // The executor owns the writer; reopen an in-process store afterwards for afterEach.
    await env.store.close();
    const executor = await SqliteExecutor.create({ filename: ledger.filename, readers: 2 });
    const api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      ...executor.services(),
      logError: () => undefined,
    });
    try {
      const host = new URL(await api.listen()).host;
      await requests(async (url, payload) => {
        const reply = await api.app.inject({ method: "POST", url, headers: { host }, payload });
        return { statusCode: reply.statusCode, body: reply.json() };
      });
    } finally {
      await api.close();
      await executor.close();
      env.store = createMasterDataStore({ filename: ledger.filename });
    }
  }
  return {
    ...steps,
    postFixed,
    cancelCommand,
    cancelOn,
    inventoryRows,
    consumptionRows,
    foreignKeyProblems,
    snapshot,
    withRepository,
    withFailingAudit,
    countedCalls,
    rebindInventory,
    overHttp,
  };
}

export interface HttpReply {
  readonly statusCode: number;
  readonly body: unknown;
}

/** INV-17a: the fixed clock every count event and header records (task "夹具时间与 ID"). */
export const COUNT_RECORDED_AT = "2026-06-30T00:00:00.000Z";
type CountLines = SubmitInventoryCount["lines"];
/** The count service on `store` (the test's own by default); ids are the caller's, the clock fixed. */
export function countSteps(env: InventoryTestLedger, store?: InventoryCountStore) {
  const service = () =>
    new InventoryCountService(store ?? env.store, env.ledger.journals, {
      ...journalTools,
      now: () => COUNT_RECORDED_AT,
    });
  const company = "DEFAULT";
  const submitCount = (countId: string, countDate: string, lines: CountLines) =>
    service().submit({ company, countId, countDate, note: "", lines });
  const approval = (countId: string, accountingDate: string) => ({
    company,
    countId,
    accountingDate,
    acknowledgeSimulated: true,
  });
  async function approveCount(countId: string, accountingDate: string) {
    const command = approval(countId, accountingDate);
    const { fingerprint } = await service().previewApprove(command);
    return service().approve({ ...command, fingerprint });
  }
  async function cancelCount(countId: string, accountingDate: string) {
    const command = { company, countId, accountingDate };
    const { fingerprint } = await service().previewCancel(command);
    return service().cancel({ ...command, fingerprint });
  }
  /** Every count, line and event row, by key. */
  const countRows = () =>
    withReadonly(env.ledger.filename, (raw) =>
      Object.fromEntries(
        ["inventory_counts", "inventory_count_lines", "inventory_count_events"].map((table) => [
          table,
          raw.prepare(`SELECT * FROM ${table} ORDER BY 1,2,3`).all(),
        ]),
      ),
    );
  return { service, submitCount, approval, approveCount, cancelCount, countRows };
}

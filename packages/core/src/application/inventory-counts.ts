// INV-17a (inventory design §16, INV-17 decisions 1–5): the stocktake service. Submit snapshots
// the book; approve and cancel check in the fixed order, compare the preview fingerprint, then
// write journal → event → movements → layers → consumptions in one store transaction (D656).
import {
  DomainError,
  journalError,
  type Page,
  tradeDocumentError,
  tradeEffective,
} from "@erp/core/domain";
import { type CountAction, countDifference, nextCountState } from "../domain/inventory-counts.ts";
import {
  type CountDifferenceLine,
  type CountPosting,
  countPostings,
  groupedJournalLines,
  planCountJournal,
  productParams,
} from "./inventory-count-journal.ts";
import type {
  ApproveInventoryCount,
  CancelInventoryCount,
  CountPreviewSummary,
  InventoryCountEventKind,
  InventoryCountLine,
  InventoryCountLinesQuery,
  InventoryCountPageQuery,
  InventoryCountPreview,
  InventoryCountRecord,
  InventoryCountScope,
  InventoryCountStore,
  InventoryCountSummary,
  RejectInventoryCount,
  SubmitInventoryCount,
} from "./inventory-count-repository.ts";
import {
  COUNT_LINE_LIMIT,
  checkCountLines,
  requireCountShape,
  submitCount,
} from "./inventory-count-submit.ts";
import { writeCountPostings, writeCountReversals } from "./inventory-count-writes.ts";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import { assertLastGroup, reversedLayers } from "./trade-inventory-cancel.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import {
  INVENTORY_COUNT_BOOK_CHANGED,
  INVENTORY_COUNT_STATE,
  INVENTORY_DATE_ORDER,
  TradeInventoryError,
} from "./trade-inventory-errors.ts";
import { distinct } from "./trade-inventory-lines.ts";

export type * from "./inventory-count-repository.ts";
export type { CountPosting } from "./inventory-count-journal.ts";
/** AI-11: a count draft to check; the date and lines a submit would carry. */
export type CountDraft = Pick<SubmitInventoryCount, "company" | "countDate" | "lines">;

interface CountDeps {
  readonly journals: JournalService;
  readonly tools: JournalTools;
}
/** A checked approval or cancellation: its preview and the inventory rows its journal carries. */
interface CountPlan extends InventoryCountPreview {
  readonly count: InventoryCountRecord;
  readonly accountingDate: string;
  readonly preview: JournalPreview | null;
  /** D809: the journal is null when the count carries no cost. */
  readonly write: (repo: InventoryCountScope, journalId: string | null) => Promise<void>;
}

export class InventoryCountService {
  private readonly store: InventoryCountStore;
  private readonly deps: CountDeps;
  constructor(store: InventoryCountStore, journals: JournalService, tools: JournalTools) {
    this.store = store;
    this.deps = { journals, tools };
  }
  submit(command: SubmitInventoryCount): Promise<InventoryCountRecord> {
    return this.store.write(async (repo) => {
      requireCountShape(command.lines);
      const company = found(await repo.company(command.company));
      return found(await submitCount(repo, this.deps.tools, company, command));
    });
  }
  /** AI-11 (D881 ②): submit's checks and book on a draft, without a number or any write. */
  previewDraft(draft: CountDraft): Promise<InventoryCountLine[]> {
    return this.store.read(async (repo) => {
      requireCountShape(draft.lines);
      return checkCountLines(repo, found(await repo.company(draft.company)), draft);
    });
  }
  previewApprove(command: ApproveInventoryCount): Promise<InventoryCountPreview> {
    return this.store.read(async (repo) => previewOf(await planApproval(repo, this.deps, command)));
  }
  approve(command: ApproveInventoryCount): Promise<InventoryCountRecord> {
    return this.store.write(async (repo) =>
      this.post(
        repo,
        await planApproval(repo, this.deps, command),
        command.fingerprint,
        "approved",
      ),
    );
  }
  previewCancel(command: CancelInventoryCount): Promise<InventoryCountPreview> {
    return this.store.read(async (repo) => previewOf(await planCancel(repo, this.deps, command)));
  }
  cancel(command: CancelInventoryCount): Promise<InventoryCountRecord> {
    return this.store.write(async (repo) =>
      this.post(repo, await planCancel(repo, this.deps, command), command.fingerprint, "cancelled"),
    );
  }
  reject(command: RejectInventoryCount): Promise<InventoryCountRecord> {
    return this.store.write(async (repo) => {
      const { count } = await countFor(repo, command, "reject");
      await repo.insertCountEvent({
        ...eventOf(count, "rejected", this.deps.tools),
        accountingDate: null,
        journalId: null,
        reason: command.reason,
      });
      return found(await repo.readCount(count.company, count.countId));
    });
  }
  /** INV-17b: the reads behind the HTTP list, detail and lines endpoints. */
  list(company: string, query: InventoryCountPageQuery): Promise<Page<InventoryCountSummary>> {
    return this.store.read(async (repo) =>
      repo.countPage(found(await repo.company(company)).code, query),
    );
  }
  detail(company: string, countId: string): Promise<InventoryCountRecord> {
    return this.store.read(async (repo) =>
      found(await repo.readCount(found(await repo.company(company)).code, countId)),
    );
  }
  lines(
    company: string,
    countId: string,
    query: InventoryCountLinesQuery,
  ): Promise<Page<InventoryCountLine>> {
    return this.store.read(async (repo) => {
      const count = found(await repo.readCount(found(await repo.company(company)).code, countId));
      return repo.countLines(count.company, count.countId, query);
    });
  }
  /** §16.9: the plan just re-checked must be the one previewed; then D656's write order. */
  private async post(
    repo: InventoryCountScope,
    plan: CountPlan,
    fingerprint: string | undefined,
    kind: InventoryCountEventKind,
  ): Promise<InventoryCountRecord> {
    if (fingerprint !== plan.fingerprint) tradeDocumentError("fingerprint", "stale", true);
    const { journals, tools } = this.deps;
    const event = eventOf(plan.count, kind, tools);
    const receipt = plan.preview && (await journals.commit(repo, plan.preview, event.receiptKey));
    const journalId = receipt ? receipt.journalIds[0] : null;
    await repo.insertCountEvent({
      ...event,
      accountingDate: plan.accountingDate,
      journalId,
      reason: null,
    });
    await plan.write(repo, journalId);
    return found(await repo.readCount(plan.count.company, plan.count.countId));
  }
}

const previewOf = ({ fingerprint, journal, summary }: CountPlan): InventoryCountPreview => ({
  fingerprint,
  journal,
  summary,
});
type Moved = { readonly kind: "shortage" | "surplus"; readonly costMinor: number };
/** D823: lines and cost per direction, counted from what approve or cancel actually moves. */
function summaryOf(moved: readonly Moved[]): CountPreviewSummary {
  const total = (kind: Moved["kind"]) => {
    const side = moved.filter((item) => item.kind === kind);
    return { lines: side.length, costMinor: side.reduce((sum, item) => sum + item.costMinor, 0) };
  };
  return { shortage: total("shortage"), surplus: total("surplus") };
}
const eventOf = (
  count: InventoryCountRecord,
  kind: InventoryCountEventKind,
  tools: JournalTools,
) => ({
  company: count.company,
  countId: count.countId,
  kind,
  receiptKey: tools.id(),
  recordedAt: tools.now(),
});
function found<T>(value: T | null): T {
  if (value === null) throw new DomainError("NOT_FOUND");
  return value;
}

/** INV-17 decision 2: every action is a legal move of the count's state (D751). */
async function countFor(
  repo: InventoryCountScope,
  command: { company: string; countId: string },
  action: CountAction,
) {
  const company = found(await repo.company(command.company));
  const count = found(await repo.readCount(company.code, command.countId));
  if (typeof nextCountState(count.state, action) !== "string")
    throw new TradeInventoryError(INVENTORY_COUNT_STATE, "countId", { state: count.state, action });
  return { company, count };
}

/** §16.11: the accounting date's period is open for both `trade` and `tax`. */
async function requireOpenPeriod(repo: InventoryCountScope, company: string, day: string) {
  const period = await repo.period(company, day.slice(0, 7));
  if (
    period?.status !== "open" ||
    !(["trade", "tax"] as const).every((module) => period.modules.includes(module))
  )
    journalError("date", "period");
}

/** INV-17 decision 3: shape → state → period → date chain → book → accounts → cost → stock → size. */
async function planApproval(
  repo: InventoryCountScope,
  deps: CountDeps,
  command: ApproveInventoryCount,
): Promise<CountPlan> {
  if (command.acknowledgeSimulated !== true) tradeDocumentError("acknowledgeSimulated", "shape");
  const { company, count } = await countFor(repo, command, "approve");
  const day = command.accountingDate;
  await requireOpenPeriod(repo, company.code, day);
  const lines = (
    await repo.countLines(company.code, count.countId, {
      onlyDifferences: false,
      limit: COUNT_LINE_LIMIT,
    })
  ).items;
  const differing = differences(lines);
  await requireCountDate(repo, count, differing, day);
  await requireUnchangedBook(repo, count, lines);
  const postings = countPostings({
    lines: differing,
    ...(await postingReads(repo, company.code, differing, day)),
  });
  const journalLines = groupedJournalLines(postings, company.scale);
  const input = {
    draftId: deps.tools.id(),
    number: count.number,
    accountingDate: day,
    lines: journalLines,
    reverses: null,
  };
  const preview = countHasCost(postings)
    ? await planCountJournal(deps.journals, repo, company, input)
    : null;
  return {
    count,
    accountingDate: day,
    preview,
    journal: preview?.plan ?? null,
    summary: summaryOf(postings),
    fingerprint: deps.tools.hash([
      "inventory-count-approve-v1",
      count.countId,
      day,
      postings,
      journalLines,
    ]),
    write: (scope, journalId) =>
      writeCountPostings(scope, { count, accountingDate: day, journalId }, postings),
  };
}

/** D809: a count posts a journal iff any of its movements carries cost. */
const countHasCost = (postings: readonly CountPosting[]) =>
  postings.some((posting) => posting.costMinor > 0);

const differences = (lines: readonly InventoryCountLine[]): CountDifferenceLine[] =>
  lines.flatMap(
    ({ lineNo, product, bookQuantityMicros, countedQuantityMicros, surplusCostMinor }) => {
      const { kind, quantityMicros } = countDifference(bookQuantityMicros, countedQuantityMicros);
      return kind === "none" ? [] : [{ lineNo, product, kind, quantityMicros, surplusCostMinor }];
    },
  );

/** §16.3, D753: posting may not precede the count date or any differing product's high-water. */
async function requireCountDate(
  repo: InventoryCountScope,
  count: InventoryCountRecord,
  lines: readonly CountDifferenceLine[],
  day: string,
) {
  const products = lines.map((line) => line.product);
  const highWater = products.length
    ? await repo.inventoryHighWater(count.company, products)
    : new Map();
  const earliestDate = [count.countDate, ...highWater.values()].sort().at(-1) ?? count.countDate;
  if (earliestDate > day)
    throw new TradeInventoryError(INVENTORY_DATE_ORDER, "accountingDate", { earliestDate });
}

/** §16.3: the book on the count date must still be the snapshot taken at submission. */
async function requireUnchangedBook(
  repo: InventoryCountScope,
  count: InventoryCountRecord,
  lines: readonly InventoryCountLine[],
) {
  const book = await repo.bookAsOf(
    count.company,
    lines.map((line) => line.product),
    count.countDate,
  );
  const changed = lines.filter((line) => (book.get(line.product) ?? 0) !== line.bookQuantityMicros);
  if (changed.length)
    throw new TradeInventoryError(
      INVENTORY_COUNT_BOOK_CHANGED,
      "lines",
      productParams(changed.map((line) => line.product)),
    );
}

/** D789: three batch reads whatever the line count — configs, latest layers, open layers. */
async function postingReads(
  repo: InventoryCountScope,
  company: string,
  lines: readonly CountDifferenceLine[],
  day: string,
) {
  const productsOf = (kind: CountDifferenceLine["kind"]) =>
    lines.filter((line) => line.kind === kind).map((line) => line.product);
  const configs = await repo.tradeConfigsByCodes(
    company,
    "tradeProduct",
    lines.map((line) => line.product),
  );
  return {
    configs: new Map(
      configs
        .filter((config) => tradeEffective(config, day))
        .map((config) => [config.code, config]),
    ),
    latest: await repo.latestLayers(company, productsOf("surplus")),
    openLayers: await repo.inventoryOpenLayers(company, productsOf("shortage")),
  };
}

/** §16.8: the count's movements reversed with its journal, if it is still each product's last group. */
async function planCancel(
  repo: InventoryCountScope,
  deps: CountDeps,
  command: CancelInventoryCount,
): Promise<CountPlan> {
  const { company, count } = await countFor(repo, command, "cancel");
  const day = command.accountingDate;
  await requireOpenPeriod(repo, company.code, day);
  const movements = (await repo.countMovements(company.code, count.countId)).filter(
    (movement) => movement.reversesSequence === null,
  );
  const products = distinct(movements.map((movement) => movement.product));
  await assertInventoryDate(repo, company.code, products, day);
  if (movements.length)
    await assertLastGroup(repo, products, movements[0], { kind: "count", id: count.countId });
  const sequencesOf = (kind: string) =>
    movements.filter((movement) => movement.kind === kind).map((movement) => movement.sequence);
  const layers = movements.length
    ? await reversedLayers(repo, company.code, {
        issues: sequencesOf("count_shortage"),
        receipts: sequencesOf("count_surplus"),
      })
    : [];
  const approved = count.events.find((event) => event.kind === "approved")?.journalId ?? null;
  const input = {
    draftId: deps.tools.id(),
    number: count.number,
    accountingDate: day,
    lines: [],
    reverses: approved,
  };
  const preview = approved ? await planCountJournal(deps.journals, repo, company, input) : null;
  return {
    count,
    accountingDate: day,
    preview,
    journal: preview?.plan ?? null,
    summary: summaryOf(
      movements.map((movement) => ({
        kind: movement.kind === "count_surplus" ? "surplus" : "shortage",
        costMinor: movement.costMinor,
      })),
    ),
    fingerprint: deps.tools.hash([
      "inventory-count-cancel-v1",
      count.countId,
      day,
      approved,
      movements,
      layers,
    ]),
    write: (scope, journalId) =>
      writeCountReversals(scope, { count, accountingDate: day, journalId }, movements, layers),
  };
}

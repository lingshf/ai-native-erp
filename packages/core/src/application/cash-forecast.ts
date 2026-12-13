import {
  type CashForecastQuery,
  type CashForecastResultDto,
  cashForecastAssumptions,
  cashForecastIssues,
} from "@erp/core/contracts/cash-forecast";
import { type CashForecastItem, cashForecast } from "@erp/core/contracts/cash-forecast-calc";
import { DomainError, checkedCode, type TradeReportItem } from "@erp/core/domain";
import type { JournalTools } from "./journals.ts";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import { tradeReportDates } from "./trade-reporting.ts";

// FG27-A (D1185 ①③): the read-only cash forecast. Cash and open items are read at one cut-off,
// the last day of the month before the start month; nothing is written or saved.

export type CashForecastReason = "field" | "stale_snapshot" | "amount_range";
const statusOf = { field: 400, stale_snapshot: 409, amount_range: 422 } as const;

const codeOf = {
  field: "INVALID_INPUT",
  stale_snapshot: "CONFLICT",
  amount_range: "INVALID_INPUT",
} as const;

/**
 * A cash-forecast rejection; HTTP answers `statusCode` and passes `reason` and `params` on. A
 * DomainError, so it leaves the read transactions of the endpoint and of ✦ unchanged.
 */
export class CashForecastError extends DomainError {
  readonly statusCode: (typeof statusOf)[CashForecastReason];
  readonly reason: CashForecastReason;
  readonly params: Readonly<Record<string, string>>;
  constructor(reason: CashForecastReason, params: Record<string, string> = {}) {
    super(codeOf[reason]);
    this.statusCode = statusOf[reason];
    this.reason = reason;
    this.params = params;
  }
}

/** Large enough that a typical book is one page; the forecast always reads every page. */
const ITEM_PAGE = 5_000;

/** The month before `month` (`YYYY-MM`). */
export function previousMonth(month: string): string {
  const [year, number] = month.split("-").map(Number) as [number, number];
  const date = new Date(Date.UTC(year, number - 2, 1));
  return date.toISOString().slice(0, 7);
}

function checkedAssumptions(query: CashForecastQuery) {
  const [issue] = cashForecastIssues(query);
  if (issue) throw new CashForecastError("field", { field: issue.field, rule: issue.code });
  return cashForecastAssumptions(query)!;
}

async function allOpenItems(repo: MasterDataRepository, company: string, cutoff: string) {
  const items: TradeReportItem[] = [];
  let cursor: string | undefined;
  do {
    const page = await repo.tradeReport(company, {}, cutoff, cutoff, {
      limit: ITEM_PAGE,
      ...(cursor === undefined ? {} : { cursor }),
    });
    items.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return items;
}

/** Both change stamps, read before and after the sources to detect a moving book. */
async function stamps(repo: MasterDataRepository, company: string) {
  const report = await repo.reportSnapshot(company);
  return JSON.stringify([report, await repo.tradeReportStamp(company)]);
}

async function readSources(repo: MasterDataRepository, company: string, month: string) {
  const { cutoff } = tradeReportDates(month, `${month}-01`);
  const rows = await repo.reportBalances(company, month, "adjusted");
  const cash = rows
    .filter((row) => row.reportGroup === "cash")
    .map((row) => ({ code: row.code, balance: row.closing }));
  const items = await allOpenItems(repo, company, cutoff);
  return { cutoff, cash, items };
}

async function consistentSources(repo: MasterDataRepository, company: string, month: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const before = await stamps(repo, company);
    const sources = await readSources(repo, company, month);
    if ((await stamps(repo, company)) === before) return sources;
  }
  throw new CashForecastError("stale_snapshot");
}

type Sources = Awaited<ReturnType<typeof readSources>>;

/** Everything a displayed value depends on, including unscheduled credits and advances. */
function snapshotOf(tools: JournalTools, sources: Sources) {
  return tools.hash([
    "cash-forecast-v1",
    sources.cutoff,
    sources.cash.map((row) => [row.code, row.balance]),
    sources.items.map((item) => [
      item.documentId,
      item.currentVersion,
      item.side,
      item.kind,
      item.dueDate,
      item.remainingAccGrossMinor,
    ]),
  ]);
}

const forecastItem = (item: TradeReportItem): CashForecastItem => ({
  side: item.side,
  kind: item.kind,
  dueDate: item.dueDate,
  amount: item.remainingAccGrossMinor,
});

/**
 * The forecast for a company and the page's assumptions (strings as typed). Unknown company 404;
 * a field problem, or a start month whose previous month is not a company period, is 400.
 */
export async function readCashForecast(
  repo: MasterDataRepository,
  tools: JournalTools,
  query: CashForecastQuery,
): Promise<CashForecastResultDto> {
  checkedCode(query.company);
  const assumptions = checkedAssumptions(query);
  if (!(await repo.company(query.company))) throw new DomainError("NOT_FOUND");
  const cutoffMonth = previousMonth(assumptions.month);
  if (!(await repo.period(query.company, cutoffMonth)))
    throw new CashForecastError("field", { field: "month", rule: "out_of_range" });
  const sources = await consistentSources(repo, query.company, cutoffMonth);
  const outcome = cashForecast(
    { cash: sources.cash.map((row) => row.balance), items: sources.items.map(forecastItem) },
    assumptions,
  );
  if (outcome.status === "amount_range") throw new CashForecastError("amount_range");
  return {
    company: query.company,
    month: assumptions.month,
    cutoff: sources.cutoff,
    generatedAt: tools.now(),
    snapshot: snapshotOf(tools, sources),
    assumptions,
    ...outcome.figures,
  };
}

/** FG27-A (D1185 ③): its own service, so trade documents' cold-start graph stays contract-free. */
export class CashForecastService {
  private readonly store: MasterDataStore;
  private readonly tools: JournalTools;
  constructor(store: MasterDataStore, tools: JournalTools) {
    this.store = store;
    this.tools = tools;
  }
  cashForecast(query: CashForecastQuery) {
    return this.store.read((repo) => this.cashForecastOn(repo, query));
  }
  /** The forecast on a caller's read, for the `cashForecast` interpret scope. */
  cashForecastOn(repo: MasterDataRepository, query: CashForecastQuery) {
    return readCashForecast(repo, this.tools, query);
  }
}

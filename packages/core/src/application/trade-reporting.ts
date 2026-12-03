import {
  DomainError,
  checkedCode,
  checkedJournalId,
  checkedPage,
  checkedTeachingMonth,
  type AgeingBucket,
  type TradeCurrencyAgeing,
  type TradeReport,
  type TradeReportItem,
  type TradeReportQuery,
  type TradeReportScope,
  type TradeReconciliation,
  type TradeReconciliationRow,
  type PageQuery,
} from "@erp/core/domain";
import { FxError } from "./fx-errors.ts";
import type { MasterDataRepository } from "./master-data.ts";
import type { JournalTools } from "./journals.ts";

export interface TradeReportingRepository {
  tradeReportStamp(company: string): Promise<string>;
  tradeReport(
    company: string,
    scope: TradeReportScope,
    cutoff: string,
    ageingDate: string,
    query: PageQuery,
  ): Promise<Pick<TradeReport, "items" | "nextCursor" | "totals">>;
  // `totals` there holds one row per currency found in scope, in any order (see ageingTotals).
  tradeReportItem(
    company: string,
    id: string,
    cutoff: string,
    ageingDate: string,
  ): Promise<TradeReportItem | null>;
  tradeReconciliation(company: string, cutoff: string): Promise<readonly TradeReconciliationRow[]>;
  /**
   * AI-06 (D864): the same totals as `tradeReport` (one row per currency, any order) and the
   * `overdueLimit` most overdue open invoices (overdue days descending, then itemId), in one read.
   */
  tradeAgeing(
    company: string,
    scope: Pick<TradeReportScope, "side">,
    cutoff: string,
    ageingDate: string,
    overdueLimit: number,
  ): Promise<TradeAgeingSummary>;
}
/** One overdue open invoice, without its party, number or itemId (D864). */
export interface TradeOverdueItem {
  readonly currency: string;
  readonly remainingGrossMinor: number;
  readonly dueDate: string;
  readonly overdueDays: number;
  readonly ageingBucket: Exclude<AgeingBucket, "notDue">;
}
export interface TradeAgeingSummary {
  readonly totals: readonly TradeCurrencyAgeing[];
  readonly overdue: readonly TradeOverdueItem[];
}
export function tradeReportDates(month: string | undefined, now: string) {
  if (month !== undefined) checkedTeachingMonth(month);
  const asOf =
    month === undefined
      ? null
      : `${month}-${new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()}`;
  return { asOf, cutoff: asOf ?? "9999-12-31", ageingDate: asOf ?? now.slice(0, 10) };
}
async function companyExists(repo: MasterDataRepository, company: string) {
  checkedCode(company);
  const found = await repo.company(company);
  if (!found) throw new DomainError("NOT_FOUND");
  return found;
}
const FOREIGN_GROUP_LIMIT = 999;
const ageingKeys = [
  "invoiceGrossMinor",
  "notDue",
  "overdue1_30",
  "overdue31_60",
  "overdue61_90",
  "overdue91Plus",
  "creditGrossMinor",
  "advanceGrossMinor",
  "accGrossMinor",
] as const;
/**
 * D778: the accounting currency's group always comes first (all 0 when it has no items); each
 * foreign currency with any non-zero total follows, by code. Currencies are never added together.
 */
export function ageingTotals(
  accounting: string,
  found: readonly TradeCurrencyAgeing[],
): TradeCurrencyAgeing[] {
  const zero = Object.fromEntries(ageingKeys.map((key) => [key, 0]));
  const own = found.find((group) => group.currency === accounting);
  const foreign = found
    .filter((group) => group.currency !== accounting && ageingKeys.some((key) => group[key]))
    .sort((a, b) => (a.currency < b.currency ? -1 : 1));
  if (foreign.length > FOREIGN_GROUP_LIMIT)
    throw new FxError("FX_REPORT_CURRENCY_LIMIT", { count: String(foreign.length) });
  return [own ?? ({ currency: accounting, ...zero } as TradeCurrencyAgeing), ...foreign];
}
export async function readTradeReport(
  repo: MasterDataRepository,
  tools: JournalTools,
  company: string,
  query: TradeReportQuery,
): Promise<TradeReport> {
  checkedCode(company);
  checkedPage(query);
  if (query.party !== undefined) checkedCode(query.party);
  if (query.side !== undefined && query.side !== "AP" && query.side !== "AR")
    throw new DomainError("INVALID_INPUT");
  if (query.cursor !== undefined) checkedJournalId(query.cursor);
  if (
    (query.cursor && !query.snapshot) ||
    (query.snapshot !== undefined && !/^[0-9a-f]{64}$/u.test(query.snapshot))
  )
    throw new DomainError("INVALID_INPUT");
  const dates = tradeReportDates(query.month, tools.now());
  const { currency } = await companyExists(repo, company);
  const scope = {
    ...(query.month === undefined ? {} : { month: query.month }),
    ...(query.side === undefined ? {} : { side: query.side }),
    ...(query.party === undefined ? {} : { party: query.party }),
  };
  const snapshot = tools.hash([
    company,
    scope,
    dates.ageingDate,
    await repo.tradeReportStamp(company),
  ]);
  if (query.snapshot !== undefined && query.snapshot !== snapshot)
    throw new DomainError("CONFLICT");
  const report = await repo.tradeReport(company, scope, dates.cutoff, dates.ageingDate, query);
  const totals = ageingTotals(currency, report.totals);
  return {
    company,
    basis: dates.asOf ? "monthEnd" : "current",
    asOf: dates.asOf,
    ageingDate: dates.ageingDate,
    snapshot,
    ...report,
    totals,
    accountingTotal: {
      currency,
      grossMinor: totals.reduce((sum, group) => sum + group.accGrossMinor, 0),
    },
  };
}
export async function readTradeReconciliation(
  repo: MasterDataRepository,
  tools: JournalTools,
  company: string,
  month?: string,
): Promise<TradeReconciliation> {
  const dates = tradeReportDates(month, tools.now());
  await companyExists(repo, company);
  return {
    company,
    asOf: dates.asOf,
    basis: "debitMinusCredit",
    scope: "companyAllParties",
    rows: await repo.tradeReconciliation(company, dates.cutoff),
  };
}

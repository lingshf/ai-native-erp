import type { OpenItem, Page, PageQuery, TradeSide } from "./index.ts";

export const ageingBuckets = [
  "notDue",
  "overdue1_30",
  "overdue31_60",
  "overdue61_90",
  "overdue91Plus",
] as const;
export type AgeingBucket = (typeof ageingBuckets)[number];
const DAY_MS = 86_400_000;
/**
 * AI-21 (D1038): days past `dueDate` on business day `day` while the item is open (0 up to and on
 * the due date); null for a settled or cancelled item. Same day count as the report projection's
 * `julianday(day) − julianday(due_date)`.
 */
export function overdueDays(
  dueDate: string,
  day: string,
  status: OpenItem["status"],
): number | null {
  if (status !== "open") return null;
  const days = (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${dueDate}T00:00:00Z`)) / DAY_MS;
  return Math.max(0, days);
}
export interface TradeReportScope {
  readonly month?: string;
  readonly side?: TradeSide;
  readonly party?: string;
}
export interface TradeReportQuery extends TradeReportScope, PageQuery {
  readonly snapshot?: string;
}
export interface TradeReportItem {
  readonly kind: OpenItem["kind"];
  readonly side: TradeSide;
  readonly documentId: string;
  readonly party: string;
  readonly currency: string;
  readonly externalNo: string;
  readonly version: number;
  readonly currentVersion: number;
  readonly accountingDate: string;
  readonly documentDate: string;
  readonly dueDate: string | null;
  readonly remainingNetMinor: number;
  readonly remainingTaxMinor: number;
  readonly remainingGrossMinor: number;
  /** D828: the accounting-currency balance at the cutoff; equals remainingGrossMinor for own items. */
  readonly remainingAccGrossMinor: number;
  readonly overdueDays: number | null;
  readonly ageingBucket: AgeingBucket | null;
  readonly controlAccount: string;
  readonly sourceReference: string;
  readonly journalId: string;
}
export interface TradeAgeing {
  readonly invoiceGrossMinor: number;
  readonly notDue: number;
  readonly overdue1_30: number;
  readonly overdue31_60: number;
  readonly overdue61_90: number;
  readonly overdue91Plus: number;
  readonly creditGrossMinor: number;
  readonly advanceGrossMinor: number;
}
/** D778: one currency's ageing totals, in that currency's minor units. */
export interface TradeCurrencyAgeing extends TradeAgeing {
  readonly currency: string;
  /** D828: the group's remainingAccGrossMinor added up, in accounting-currency minor units. */
  readonly accGrossMinor: number;
}
export interface TradeReport extends Page<TradeReportItem> {
  readonly company: string;
  readonly basis: "current" | "monthEnd";
  readonly asOf: string | null;
  readonly ageingDate: string;
  readonly snapshot: string;
  /** The accounting currency first, then each foreign currency with a balance, by code. */
  readonly totals: readonly TradeCurrencyAgeing[];
  /** D828: the only cross-currency sum, in the company's accounting currency. */
  readonly accountingTotal: { readonly currency: string; readonly grossMinor: number };
}
export interface TradeReconciliationRow {
  readonly account: string;
  /**
   * AP/AR: signed open-item balance. INVENTORY (INV-05): signed movement cost through the
   * cutoff, by the account frozen on the layer; its opening is always 0.
   */
  readonly subledgerMinor: number;
  readonly tradeGlMinor: number;
  /** P: signed original amount of legacy-opening items on or before the cutoff (D25). */
  readonly openingGlMinor: number;
  readonly otherSourceMinor: number;
  readonly glMinor: number;
  readonly tradeDifferenceMinor: number;
  readonly differenceMinor: number;
}
export interface TradeReconciliation {
  readonly company: string;
  readonly asOf: string | null;
  readonly basis: "debitMinusCredit";
  readonly scope: "companyAllParties";
  readonly rows: readonly TradeReconciliationRow[];
}

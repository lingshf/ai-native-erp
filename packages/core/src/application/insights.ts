// AI-05 (D839): the home page's "needs attention" list, computed on read with fixed rules and no
// AI. Every item is scoped to one company and one month and links to the page that resolves it.
import {
  DomainError,
  checkedCode,
  checkedTeachingMonth,
  formatMinor,
  type Period,
} from "@erp/core/domain";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import { closeBlockers } from "./period-close.ts";
import { tradeReportDates } from "./trade-reporting.ts";

export type InsightCategory =
  | "overdueReceivables"
  | "overduePayables"
  | "journalDrafts"
  | "eventQueue"
  | "closeBlockers"
  | "zeroCostStock"
  | "fxExposure";
export type InsightSide = "AR" | "AP";
/** The fixed display order; the contract's `insightCategories` must match (core test). */
export const insightCategoryOrder: readonly InsightCategory[] = [
  "overdueReceivables",
  "overduePayables",
  "journalDrafts",
  "eventQueue",
  "closeBlockers",
  "zeroCostStock",
  "fxExposure",
];
/** One currency's figure; `amountMinor` is in that currency's minor units at `scale`. */
export interface InsightCurrencyTotal {
  readonly currency: string;
  readonly scale: number;
  readonly count: number;
  readonly amountMinor: number;
}
export interface InsightOverdueItem {
  readonly documentId: string;
  readonly number: string;
  readonly party: string;
  readonly dueDate: string;
  readonly amountMinor: number;
}
export interface InsightsRepository {
  /** Overdue invoices with a positive balance on `ageingDate`, one row per currency. */
  insightOverdue(
    company: string,
    side: InsightSide,
    cutoff: string,
    ageingDate: string,
  ): Promise<readonly InsightCurrencyTotal[]>;
  /** Up to `limit` of them in one currency: earliest due first, then largest balance, then id. */
  insightOverdueTop(
    company: string,
    side: InsightSide,
    currency: string,
    cutoff: string,
    ageingDate: string,
    limit: number,
  ): Promise<readonly InsightOverdueItem[]>;
  /** Products holding FIFO quantity whose remaining cost is zero (D823). */
  insightZeroCostProducts(company: string): Promise<number>;
  /** Net open AR less AP per foreign currency (items with a nonzero balance), any order. */
  insightForeignOpen(
    company: string,
    cutoff: string,
    ageingDate: string,
  ): Promise<readonly InsightCurrencyTotal[]>;
}
export interface Insight {
  readonly id: string;
  readonly category: InsightCategory;
  readonly count: number;
  readonly amount?: string;
  readonly currency?: string;
  readonly href: string;
  readonly top?: readonly (Omit<InsightOverdueItem, "amountMinor"> & {
    amount: string;
    href: string;
  })[];
}
export interface Insights {
  readonly company: string;
  readonly month: string | null;
  readonly items: readonly Insight[];
}

export const insightTopLimit = 5;
const byCurrency = (a: InsightCurrencyTotal, b: InsightCurrencyTotal) =>
  a.currency < b.currency ? -1 : a.currency > b.currency ? 1 : 0;
export function insightHref(path: string, params: Record<string, string>): string {
  return `${path}?${new URLSearchParams(params)}`;
}

/** The default month: the earliest open period, else the latest one, else none. */
export function defaultInsightMonth(periods: readonly Pick<Period, "month" | "status">[]) {
  const sorted = [...periods].sort((a, b) => (a.month < b.month ? -1 : 1));
  return sorted.find((row) => row.status === "open")?.month ?? sorted.at(-1)?.month ?? null;
}

async function overdue(repo: MasterDataRepository, company: string, month: string) {
  const { cutoff, ageingDate } = tradeReportDates(month, "");
  const sides = [
    ["overdueReceivables", "AR"],
    ["overduePayables", "AP"],
  ] as const;
  const items: Insight[] = [];
  for (const [category, side] of sides) {
    const totals = (await repo.insightOverdue(company, side, cutoff, ageingDate))
      .filter((row) => row.count > 0)
      .sort(byCurrency);
    for (const total of totals) {
      const params = { company, month, side };
      const top = await repo.insightOverdueTop(
        company,
        side,
        total.currency,
        cutoff,
        ageingDate,
        insightTopLimit,
      );
      items.push({
        id: `${category}:${total.currency}`,
        category,
        count: total.count,
        amount: formatMinor(total.amountMinor, total.scale),
        currency: total.currency,
        href: insightHref("/trade-reports", params),
        top: top.map(({ amountMinor, ...row }) => ({
          ...row,
          amount: formatMinor(amountMinor, total.scale),
          href: insightHref("/trade-reports", { ...params, item: row.documentId }),
        })),
      });
    }
  }
  return items;
}

/**
 * The list for one company and month, in fixed category order (currencies by code within a
 * category). A category appears only when its count is above zero.
 */
export async function readInsights(
  repo: MasterDataRepository,
  company: string,
  month: string,
): Promise<Insight[]> {
  const owner = await repo.company(company);
  if (!owner || !(await repo.period(company, month))) throw new DomainError("NOT_FOUND");
  const state = await repo.closeState(company, month, owner.closeMode === "annual");
  const counted = (category: InsightCategory, count: number, href: string): Insight[] =>
    count > 0 ? [{ id: category, category, count, href }] : [];
  const { cutoff, ageingDate } = tradeReportDates(month, "");
  const foreign = (await repo.insightForeignOpen(company, cutoff, ageingDate))
    .filter((row) => row.currency !== owner.currency && row.count > 0)
    .sort(byCurrency);
  return [
    ...(await overdue(repo, company, month)),
    ...counted("journalDrafts", state.drafts, insightHref("/journals", { company })),
    ...counted("eventQueue", state.queue, insightHref("/events", { company, view: "queue" })),
    ...counted(
      "closeBlockers",
      closeBlockers(state).length,
      insightHref("/period-close", { company, month }),
    ),
    ...counted(
      "zeroCostStock",
      await repo.insightZeroCostProducts(company),
      insightHref("/inventory", { company }),
    ),
    ...foreign.map((row) => ({
      id: `fxExposure:${row.currency}`,
      category: "fxExposure" as const,
      count: row.count,
      amount: formatMinor(row.amountMinor, row.scale),
      currency: row.currency,
      href: insightHref("/trade-reports", { company, month }),
    })),
  ];
}

export class InsightsService {
  private readonly store: MasterDataStore;
  constructor(store: MasterDataStore) {
    this.store = store;
  }
  /** Read-only. Without `month`, the company's default month (see defaultInsightMonth). */
  read(query: { company: string; month?: string | undefined }): Promise<Insights> {
    checkedCode(query.company);
    if (query.month !== undefined) checkedTeachingMonth(query.month);
    return this.store.read(async (repo) => {
      if (!(await repo.company(query.company))) throw new DomainError("NOT_FOUND");
      const month = query.month ?? (await firstMonth(repo, query.company));
      const items = month === null ? [] : await readInsights(repo, query.company, month);
      return { company: query.company, month, items };
    });
  }
}

async function firstMonth(repo: MasterDataRepository, company: string) {
  const periods: Pick<Period, "month" | "status">[] = [];
  let cursor: string | undefined;
  do {
    const page = await repo.periods(company, { limit: 100, ...(cursor ? { cursor } : {}) });
    periods.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return defaultInsightMonth(periods);
}

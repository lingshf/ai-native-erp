// FAMA-08 (D846, D861): budget against the month's actual, per revenue and expense account, with
// revenue, expense and profit totals equal to the income statement. Read-only.
import { DomainError, budgetable, type ReportRow } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { decimalRatio } from "./cvp.ts";

export type BudgetVerdict = "favourable" | "unfavourable" | "even";
export interface BudgetMeasure {
  readonly budget: string;
  readonly actual: string;
  /** Actual − budget. */
  readonly variance: string;
  /** Variance ÷ budget in percent, two places half-up; null when the budget is 0. */
  readonly rate: string | null;
  readonly verdict: BudgetVerdict;
}
export interface BudgetActualLine extends BudgetMeasure {
  readonly code: string;
  readonly name: string;
  readonly category: "REVENUE" | "EXPENSE";
  readonly reportGroup: string;
  /** False for inactive or contra accounts: listed for their actual, budget fixed at 0. */
  readonly budgetable: boolean;
}
export interface BudgetActual {
  readonly company: string;
  readonly month: string;
  readonly currency: string;
  readonly scale: number;
  readonly revision: number;
  readonly rows: readonly BudgetActualLine[];
  readonly totals: {
    readonly revenue: BudgetMeasure;
    readonly expense: BudgetMeasure;
    readonly profit: BudgetMeasure;
  };
}
type Minor = { budget: bigint; actual: bigint };
type BudgetActualRepository = Pick<
  MasterDataRepository,
  "company" | "reportBalances" | "budgetMonth"
>;

export function measured({ budget, actual }: Minor, higherIsBetter: boolean, scale: number) {
  const unit = 10n ** BigInt(scale);
  const variance = actual - budget;
  const better = higherIsBetter ? variance > 0n : variance < 0n;
  return {
    budget: decimalRatio(budget, unit, scale),
    actual: decimalRatio(actual, unit, scale),
    variance: decimalRatio(variance, unit, scale),
    rate: budget === 0n ? null : decimalRatio(variance * 100n, budget, 2),
    verdict: variance === 0n ? "even" : better ? "favourable" : "unfavourable",
  } satisfies BudgetMeasure;
}

/**
 * Each account's actual is the month's net on its normal side. A saved budget counts only while the
 * account is still budgetable, so a deactivated or contra account reads 0 and drops out of the
 * totals. Revenue is better higher, expense lower, by category (D861); the totals net contra
 * accounts within their category.
 */
export function budgetActualRows(
  rows: readonly ReportRow[],
  budgets: ReadonlyMap<string, bigint>,
  scale: number,
) {
  const totals = { REVENUE: { budget: 0n, actual: 0n }, EXPENSE: { budget: 0n, actual: 0n } };
  const lines: BudgetActualLine[] = [];
  for (const row of rows) {
    if (row.category !== "REVENUE" && row.category !== "EXPENSE") continue;
    const budget = budgetable(row) ? budgets.get(row.code) : undefined;
    if (budget === undefined && row.debit === 0 && row.credit === 0) continue;
    const credit = row.normalSide === "CREDIT";
    const net = BigInt(row.debit) - BigInt(row.credit);
    const minor = { budget: budget ?? 0n, actual: credit ? -net : net };
    const sign = credit === (row.category === "REVENUE") ? 1n : -1n;
    totals[row.category].budget += sign * minor.budget;
    totals[row.category].actual += sign * minor.actual;
    lines.push({
      code: row.code,
      name: row.name,
      category: row.category,
      reportGroup: row.reportGroup,
      budgetable: budgetable(row),
      ...measured(minor, row.category === "REVENUE", scale),
    });
  }
  const { REVENUE: revenue, EXPENSE: expense } = totals;
  const profit = {
    budget: revenue.budget - expense.budget,
    actual: revenue.actual - expense.actual,
  };
  return {
    rows: lines,
    totals: {
      revenue: measured(revenue, true, scale),
      expense: measured(expense, false, scale),
      profit: measured(profit, true, scale),
    },
  };
}

/** The adjusted stage without closing journals, in accounting-currency amounts. */
export async function readBudgetActual(
  repo: BudgetActualRepository,
  company: string,
  month: string,
): Promise<BudgetActual> {
  const owner = await repo.company(company);
  if (!owner) throw new DomainError("NOT_FOUND");
  const saved = await repo.budgetMonth(company, month);
  const budgets = new Map(saved.lines.map((line) => [line.account, BigInt(line.amountMinor)]));
  const rows = await repo.reportBalances(company, month, "adjusted");
  return {
    company,
    month,
    currency: owner.currency,
    scale: owner.scale,
    revision: saved.revision,
    ...budgetActualRows(rows, budgets, owner.scale),
  };
}

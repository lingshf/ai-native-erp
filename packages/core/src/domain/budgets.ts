import { DomainError, type AccountCategory } from "./index.ts";

/** FAMA-08 (D861): a rejected budget save; HTTP names it `api.error.budget.<rule>`. */
export interface BudgetIssue {
  readonly scope: "budget";
  readonly path: string;
  readonly rule: BudgetRule;
}
export type BudgetRule = "not_budget_account" | "duplicate" | "amount" | "too_many_rows" | "stale";
export const budgetLimits = { rows: 500 } as const;

export function budgetError(path: string, rule: BudgetRule): never {
  throw new DomainError(rule === "stale" ? "CONFLICT" : "INVALID_INPUT", {
    scope: "budget",
    path,
    rule,
  });
}

/** D861: only active, non-contra revenue and expense accounts carry a budget. */
export function budgetable(account: {
  readonly category: AccountCategory;
  readonly active: boolean;
  readonly contraOf: string | null;
}): boolean {
  return (
    account.active &&
    account.contraOf === null &&
    (account.category === "REVENUE" || account.category === "EXPENSE")
  );
}

/** A non-negative decimal string with at most `scale` places, in minor units; else undefined. */
export function budgetAmountMinor(value: unknown, scale: number): bigint | undefined {
  if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,13})(?:\.\d{1,4})?$/u.test(value))
    return undefined;
  const [whole = "0", fraction = ""] = value.split(".");
  if (fraction.length > scale) return undefined;
  const minor = BigInt(whole) * 10n ** BigInt(scale) + BigInt(fraction.padEnd(scale, "0") || "0");
  return minor <= BigInt(Number.MAX_SAFE_INTEGER) ? minor : undefined;
}

export interface BudgetRowInput {
  readonly account: unknown;
  readonly amount: unknown;
}
export interface BudgetRowCheck {
  readonly lines: { readonly account: string; readonly amountMinor: bigint }[];
  readonly issues: { readonly path: (string | number)[]; readonly rule: BudgetRule }[];
}

/**
 * The PUT rules, shared with the AI draft (D861): every account is in `eligible` once, every
 * amount is a well-formed non-negative decimal at the company scale, at most 500 rows.
 */
export function checkBudgetRows(
  rows: readonly BudgetRowInput[],
  eligible: ReadonlySet<string>,
  scale: number,
): BudgetRowCheck {
  if (rows.length > budgetLimits.rows)
    return { lines: [], issues: [{ path: ["rows"], rule: "too_many_rows" }] };
  const seen = new Set<string>();
  const lines: BudgetRowCheck["lines"][number][] = [];
  const issues: BudgetRowCheck["issues"][number][] = [];
  rows.forEach((row, index) => {
    const account = typeof row.account === "string" ? row.account : "";
    const amountMinor = budgetAmountMinor(row.amount, scale);
    if (!eligible.has(account))
      issues.push({ path: ["rows", index, "account"], rule: "not_budget_account" });
    else if (seen.has(account))
      issues.push({ path: ["rows", index, "account"], rule: "duplicate" });
    if (amountMinor === undefined) issues.push({ path: ["rows", index, "amount"], rule: "amount" });
    seen.add(account);
    if (amountMinor !== undefined) lines.push({ account, amountMinor });
  });
  return { lines: issues.length ? [] : lines, issues };
}

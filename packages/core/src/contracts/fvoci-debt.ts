import {
  calculateDebtInvestment,
  type DebtInvestmentFieldCode,
  type DebtInvestmentInputs,
  type DebtInvestmentRefusal,
  debtInvestmentFieldIssue,
  debtInvestmentFieldIssues,
  type DebtInvestmentIssue,
} from "./debt-investment.ts";
import { type FvociDebtFigures, fvociDebtShown } from "./fvoci-debt-figures.ts";

// FAMA-34 (D1059): a debt investment at fair value through other comprehensive income (FA-16,
// FIN-2). The same bond as FIN-1 plus the fair values the user gives and a sale at the end of
// period d. FIN-1's rules and calculation are called, never copied; this file adds the three
// disposal fields' rules. The wire schema is fvoci-debt-schema.ts; the figures fvoci-debt-figures.ts.

export interface FvociDebtInputs extends DebtInvestmentInputs {
  /** The period at whose end the bond is sold, a whole number 1–`periods`. */
  readonly disposalPeriod: string;
  /** Exactly d − 1 closing fair values, of periods 1..d−1; each 0.00–999,999,999.99. */
  readonly fairValues: readonly string[];
  /** The sale proceeds, which are also the fair value at disposal; 0.00–999,999,999.99. */
  readonly disposalPrice: string;
}

export type FvociDebtFieldCode = DebtInvestmentFieldCode | "count_mismatch";
export type FvociDebtIssuePath =
  | DebtInvestmentIssue["path"]
  | readonly ["disposalPeriod"]
  | readonly ["fairValues"]
  | readonly ["fairValues", number]
  | readonly ["disposalPrice"];
export interface FvociDebtIssue {
  readonly path: FvociDebtIssuePath;
  readonly code: FvociDebtFieldCode;
}

/** A fair value or the sale price: FIN-1's transaction-cost rule, 0.00–999,999,999.99, two places. */
export const fvociDebtAmountIssue = (value: unknown) =>
  debtInvestmentFieldIssue("transactionCosts", value);

/** The disposal period's problem once `periods` is valid: FIN-1's period rule, then at most n. */
export function fvociDebtDisposalPeriodIssue(
  value: unknown,
  periods: string,
): DebtInvestmentFieldCode | undefined {
  const code = debtInvestmentFieldIssue("periods", value);
  if (code) return code;
  return BigInt(value as string) > BigInt(periods) ? "too_large" : undefined;
}

/** The fair values' problems: their count when d is known, then each item's by index. */
function fairValueIssues(fairValues: unknown, disposalPeriod?: number): FvociDebtIssue[] {
  if (!Array.isArray(fairValues)) return [{ path: ["fairValues"], code: "count_mismatch" }];
  const counted =
    disposalPeriod !== undefined && fairValues.length !== disposalPeriod - 1
      ? [{ path: ["fairValues"], code: "count_mismatch" } as const]
      : [];
  const items = fairValues.flatMap((value: unknown, index): FvociDebtIssue[] => {
    const code = fvociDebtAmountIssue(value);
    return code ? [{ path: ["fairValues", index], code }] : [];
  });
  return [...counted, ...items];
}

/**
 * Every field's problem in the order of the form. When `periods` is invalid the disposal period is
 * not judged; when the disposal period is not judged or invalid the fair values' count is not.
 */
export function fvociDebtFieldIssues(inputs: FvociDebtInputs): FvociDebtIssue[] {
  const bond = debtInvestmentFieldIssues(inputs);
  const periodsValid = !bond.some(({ path }) => path[0] === "periods");
  const periodCode = periodsValid
    ? fvociDebtDisposalPeriodIssue(inputs.disposalPeriod, inputs.periods)
    : undefined;
  const disposalPeriod = periodsValid && !periodCode ? Number(inputs.disposalPeriod) : undefined;
  const priceCode = fvociDebtAmountIssue(inputs.disposalPrice);
  return [
    ...bond,
    ...(periodCode ? [{ path: ["disposalPeriod"], code: periodCode } as const] : []),
    ...fairValueIssues(inputs.fairValues, disposalPeriod),
    ...(priceCode ? [{ path: ["disposalPrice"], code: priceCode } as const] : []),
  ];
}

/** Some field is malformed or out of range; nothing is calculated. */
export interface FvociDebtFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FvociDebtIssue[];
}
export type FvociDebtResult = FvociDebtFigures | DebtInvestmentRefusal | FvociDebtFieldProblems;

/** FA-16's figures; FIN-1's four-key refusal unchanged when no effective rate exists; or problems. */
export function calculateFvociDebt(inputs: FvociDebtInputs): FvociDebtResult {
  const issues = fvociDebtFieldIssues(inputs);
  if (issues.length) return { status: "fieldIssues", issues };
  const amortised = calculateDebtInvestment(inputs);
  if (amortised.status === "fieldIssues") throw new TypeError("FIN-1 fields already checked");
  if (amortised.status === "invalid") return amortised;
  return fvociDebtShown(amortised, inputs);
}

export {
  fvociDebtAccounts,
  fvociDebtContextResult,
  fvociDebtSteps,
} from "./fvoci-debt-figures.ts";
export type {
  FvociDebtAccount,
  FvociDebtContextResult,
  FvociDebtDisposal,
  FvociDebtEntry,
  FvociDebtExcerpt,
  FvociDebtFigures,
  FvociDebtLine,
  FvociDebtRow,
  FvociDebtStep,
} from "./fvoci-debt-figures.ts";
export type { DebtInvestmentRefusal } from "./debt-investment.ts";

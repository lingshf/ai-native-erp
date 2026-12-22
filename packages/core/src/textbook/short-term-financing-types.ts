// MA-37 (FAMA-81, D1319): the short-term financing sample shape. Percentages are text with at
// most two places and days whole. The textbook layer cannot import contracts, so these mirror
// contracts/short-term-financing-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order. */
export interface ShortTermFinancingSampleInputs {
  readonly discountRate: string;
  readonly discountDays: string;
  readonly creditDays: string;
  readonly loanRate: string;
  readonly compensatingBalance: string;
}

/** The one claim (D1319 ⑤). */
export type ShortTermFinancingSampleChoice =
  | "borrowToTakeDiscount"
  | "forgoDiscount"
  | "indifferent";

/** The result's keys in its order, each a percentage to two places without "%". */
export interface ShortTermFinancingExpectation {
  readonly status: "calculated";
  readonly forgoCost: string;
  readonly usableShare: string;
  readonly effectiveLoanRate: string;
  readonly claims: { readonly financing: ShortTermFinancingSampleChoice };
}

export interface ShortTermFinancingContrast {
  readonly inputs: ShortTermFinancingSampleInputs;
  readonly expected: ShortTermFinancingExpectation;
}
export interface ShortTermFinancingScenario extends ShortTermFinancingContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface ShortTermFinancingIssueCase {
  readonly inputs: ShortTermFinancingSampleInputs;
  readonly issues: readonly string[];
}

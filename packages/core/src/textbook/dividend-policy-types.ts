// MA-28 (FAMA-68, D1265): the dividend-policy sample shape. Every amount is yuan and every ratio
// a percentage, with at most two places, as text. The textbook layer cannot import contracts, so
// these mirror contracts/dividend-policy-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the four inputs, in Tab order. */
export interface DividendPolicySampleInputs {
  readonly netIncome: string;
  readonly investmentRequirement: string;
  readonly targetEquityRatio: string;
  readonly payoutRatio: string;
}

/** The two claims (D1265). */
export interface DividendPolicySampleClaims {
  readonly residual: "pays" | "none";
  readonly comparison: "residual_higher" | "fixed_higher" | "equal";
}

/** The result's keys in its order; only the difference may be negative. */
export interface DividendPolicyExpectation {
  readonly status: "calculated";
  readonly equityNeed: string;
  readonly residualDividend: string;
  readonly residualRetained: string;
  readonly externalEquity: string;
  readonly fixedDividend: string;
  readonly fixedRetained: string;
  readonly difference: string;
  readonly claims: DividendPolicySampleClaims;
}

export interface DividendPolicyContrast {
  readonly inputs: DividendPolicySampleInputs;
  readonly expected: DividendPolicyExpectation;
}
export interface DividendPolicyScenario extends DividendPolicyContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface DividendPolicyIssueCase {
  readonly inputs: DividendPolicySampleInputs;
  readonly issues: readonly string[];
}

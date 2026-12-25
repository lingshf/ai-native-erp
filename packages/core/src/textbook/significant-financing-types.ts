// FA-48 (FAMA-98, D1364): the significant financing sample shape. The consideration is yuan as
// text with at most two places, the interval whole years and the rate a percentage. The textbook
// layer cannot import contracts, so these mirror contracts/significant-financing-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the four inputs, in Tab order; the timing is text so that n13 and n14 can be typed. */
export interface SignificantFinancingSampleInputs {
  readonly timing: string;
  readonly consideration: string;
  readonly years: string;
  readonly discountRate: string;
}

/** The two claims (D1364 论断清单). */
export interface SignificantFinancingSampleClaims {
  readonly expedient: "applied" | "notApplied";
  readonly price: "below" | "equal" | "above";
}

/** One row of table 2, each value to two places. */
export interface SignificantFinancingSampleYear {
  readonly opening: string;
  readonly interest: string;
  readonly closing: string;
}

/** The result: table 1, table 2 year by year (none under the expedient) and the claims. */
export interface SignificantFinancingExpectation {
  readonly status: "calculated";
  readonly consideration: string;
  readonly transactionPrice: string;
  readonly financingComponent: string;
  readonly schedule: readonly SignificantFinancingSampleYear[];
  readonly claims: SignificantFinancingSampleClaims;
}

export interface SignificantFinancingContrast {
  readonly inputs: SignificantFinancingSampleInputs;
  readonly expected: SignificantFinancingExpectation;
}
export interface SignificantFinancingScenario extends SignificantFinancingContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface SignificantFinancingIssueCase {
  readonly inputs: SignificantFinancingSampleInputs;
  readonly issues: readonly string[];
}

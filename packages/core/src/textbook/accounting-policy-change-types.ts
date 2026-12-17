// FA-36 (FAMA-69, D1271): the accounting-policy-change sample shape. Every amount is yuan and
// every rate a percentage, with at most two places, as text. The textbook layer cannot import
// contracts, so these mirror contracts/accounting-policy-change-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the six inputs, in Tab order; the practicability is "yes", "no" or unchosen (""). */
export interface AccountingPolicyChangeSampleInputs {
  readonly practicable: string;
  readonly earlierDifference: string;
  readonly priorDifference: string;
  readonly currentDifference: string;
  readonly taxRate: string;
  readonly reserveRate: string;
}

/** The three claims (D1271). */
export interface AccountingPolicyChangeSampleClaims {
  readonly method: "retrospective_application" | "prospective_application";
  readonly cumulative: "increase" | "decrease" | "none" | "not_determined";
  readonly current: "increase" | "decrease" | "none";
}

/** The result's keys in its order; the amounts are signed, null when not computed. */
export interface AccountingPolicyChangeExpectation {
  readonly status: "calculated";
  readonly earlierTaxEffect: string | null;
  readonly priorOpeningAdjustment: string | null;
  readonly priorTaxEffect: string | null;
  readonly priorNetProfitAdjustment: string | null;
  readonly cumulativeEffect: string | null;
  readonly surplusReserveAdjustment: string;
  readonly retainedEarningsAdjustment: string;
  readonly currentTaxEffect: string;
  readonly currentNetProfitEffect: string;
  readonly claims: AccountingPolicyChangeSampleClaims;
}

export interface AccountingPolicyChangeContrast {
  readonly inputs: AccountingPolicyChangeSampleInputs;
  readonly expected: AccountingPolicyChangeExpectation;
}
export interface AccountingPolicyChangeScenario extends AccountingPolicyChangeContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface AccountingPolicyChangeIssueCase {
  readonly inputs: AccountingPolicyChangeSampleInputs;
  readonly issues: readonly string[];
}

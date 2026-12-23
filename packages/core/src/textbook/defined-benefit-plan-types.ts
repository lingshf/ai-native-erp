// FA-41 (FAMA-84, D1326): the defined benefit plan sample shape. Amounts are yuan as text with at
// most two places; the discount rate is a percentage. The textbook layer cannot import
// contracts, so these mirror contracts/defined-benefit-plan-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order. */
export interface DefinedBenefitPlanSampleInputs {
  readonly openingObligation: string;
  readonly openingAssets: string;
  readonly discountRate: string;
  readonly currentServiceCost: string;
  readonly contributions: string;
  readonly benefitsPaid: string;
  readonly closingObligation: string;
  readonly closingAssets: string;
}

/** The one claim (D1326 ⑤). */
export type DefinedBenefitPlanSampleRemeasurement = "loss" | "gain" | "none";

/** The result's keys in its order, each amount signed and to two places. */
export interface DefinedBenefitPlanExpectation {
  readonly status: "calculated";
  readonly interestCost: string;
  readonly interestIncome: string;
  readonly netInterest: string;
  readonly profitOrLoss: string;
  readonly expectedObligation: string;
  readonly actuarialLoss: string;
  readonly expectedAssets: string;
  readonly returnExcludingInterest: string;
  readonly otherComprehensiveIncome: string;
  readonly openingNetLiability: string;
  readonly closingNetLiability: string;
  readonly claims: { readonly remeasurement: DefinedBenefitPlanSampleRemeasurement };
}

export interface DefinedBenefitPlanContrast {
  readonly inputs: DefinedBenefitPlanSampleInputs;
  readonly expected: DefinedBenefitPlanExpectation;
}
export interface DefinedBenefitPlanScenario extends DefinedBenefitPlanContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface DefinedBenefitPlanIssueCase {
  readonly inputs: DefinedBenefitPlanSampleInputs;
  readonly issues: readonly string[];
}

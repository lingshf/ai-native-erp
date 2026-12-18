// MA-30 (FAMA-71, D1285): the bond valuation sample shape. Amounts are yuan and rates
// percentages with at most two places, the term whole years, all as text. The textbook layer
// cannot import contracts, so these mirror contracts/bond-valuation-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order. */
export interface BondValuationSampleInputs {
  readonly faceValue: string;
  readonly couponRate: string;
  readonly discountRate: string;
  readonly years: string;
  readonly price: string;
}

/** The two claims (D1285 ④). */
export interface BondValuationSampleClaims {
  readonly pricing: "premium" | "par" | "discount";
  readonly decision: "worth" | "notWorth" | "equal";
}

/** The result's keys in its order; only D is signed. */
export interface BondValuationExpectation {
  readonly status: "calculated";
  readonly annualInterest: string;
  readonly interestPresentValue: string;
  readonly principalPresentValue: string;
  readonly bondValue: string;
  readonly valueLessPrice: string;
  readonly claims: BondValuationSampleClaims;
}

export interface BondValuationContrast {
  readonly inputs: BondValuationSampleInputs;
  readonly expected: BondValuationExpectation;
}
export interface BondValuationScenario extends BondValuationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface BondValuationIssueCase {
  readonly inputs: BondValuationSampleInputs;
  readonly issues: readonly string[];
}

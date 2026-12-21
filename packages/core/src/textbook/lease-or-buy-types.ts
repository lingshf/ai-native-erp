// MA-34 (FAMA-77, D1311): the lease-or-buy sample shape. Amounts are yuan and rates percentages
// with at most two places, the two lives whole years, all as text. The textbook layer cannot
// import contracts, so these mirror contracts/lease-or-buy-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order. */
export interface LeaseOrBuySampleInputs {
  readonly purchaseCost: string;
  readonly taxLife: string;
  readonly leaseTerm: string;
  readonly annualRent: string;
  readonly residualProceeds: string;
  readonly taxRate: string;
  readonly borrowingRate: string;
  readonly residualRate: string;
}

/** The two claims (D1311 ⑤). */
export interface LeaseOrBuySampleClaims {
  readonly decision: "leaseBetter" | "leaseNotBetter";
  readonly residualTax: "gainTaxed" | "noGainTax";
}

/**
 * The result's keys in the tables' order: the rate as a two-place percentage, the two factors to
 * four places, every amount to two places; G, TG and NAL are signed.
 */
export interface LeaseOrBuyExpectation {
  readonly status: "calculated";
  readonly afterTaxBorrowingRate: string;
  readonly annuityFactor: string;
  readonly discountFactor: string;
  readonly annualDepreciation: string;
  readonly depreciationTaxShield: string;
  readonly pvTaxShields: string;
  readonly bookValueAtEnd: string;
  readonly disposalGain: string;
  readonly gainTax: string;
  readonly afterTaxResidual: string;
  readonly pvResidual: string;
  readonly netCostOfBuying: string;
  readonly afterTaxRent: string;
  readonly pvAfterTaxRent: string;
  readonly netAdvantageOfLeasing: string;
  readonly claims: LeaseOrBuySampleClaims;
}

export interface LeaseOrBuyContrast {
  readonly inputs: LeaseOrBuySampleInputs;
  readonly expected: LeaseOrBuyExpectation;
}
export interface LeaseOrBuyScenario extends LeaseOrBuyContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface LeaseOrBuyIssueCase {
  readonly inputs: LeaseOrBuySampleInputs;
  readonly issues: readonly string[];
}

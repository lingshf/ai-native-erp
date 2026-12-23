// MA-39 (FAMA-85, D1327): the convertible bond financing sample shape. Amounts and percentages
// are text with at most two places; the term, the conversion ratio and the call year are whole.
// The textbook layer cannot import contracts, so these mirror contracts/convertible-bond-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the twelve inputs, in Tab order. */
export interface ConvertibleBondSampleInputs {
  readonly faceValue: string;
  readonly issuePrice: string;
  readonly couponRate: string;
  readonly term: string;
  readonly conversionRatio: string;
  readonly sharePrice: string;
  readonly growthRate: string;
  readonly callYear: string;
  readonly callPrice: string;
  readonly straightRate: string;
  readonly taxRate: string;
  readonly equityCost: string;
}

/** The two claims (D1327 ⑤). */
export interface ConvertibleBondSampleClaims {
  readonly conversion: "convert" | "redeem";
  readonly range: "within" | "tooLow" | "tooHigh";
}

/** The result's keys in its order: amounts to two places, then two percentages without "%". */
export interface ConvertibleBondExpectation {
  readonly status: "calculated";
  readonly coupon: string;
  readonly straightValueAtCall: string;
  readonly conversionValueAtCall: string;
  readonly floorValueAtCall: string;
  readonly investorReceives: string;
  readonly preTaxCost: string;
  readonly preTaxEquityCost: string;
  readonly claims: ConvertibleBondSampleClaims;
}

/** One row of the year table: the year end, then its straight-bond, conversion and floor values. */
export type ConvertibleBondSampleYear = readonly [number, string, string, string];

export interface ConvertibleBondContrast {
  readonly inputs: ConvertibleBondSampleInputs;
  readonly expected: ConvertibleBondExpectation;
}
export interface ConvertibleBondScenario extends ConvertibleBondContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The sample's year table, from issue to the call year. */
  readonly years: readonly ConvertibleBondSampleYear[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface ConvertibleBondIssueCase {
  readonly inputs: ConvertibleBondSampleInputs;
  readonly issues: readonly string[];
}

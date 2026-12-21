// MA-35 (FAMA-78, D1312): the option valuation sample shape. Amounts are yuan and the moves and
// rate percentages with at most two places, all as text. The textbook layer cannot import
// contracts, so these mirror contracts/option-valuation-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order. */
export interface OptionValuationSampleInputs {
  readonly stockPrice: string;
  readonly upMove: string;
  readonly downMove: string;
  readonly strikePrice: string;
  readonly riskFreeRate: string;
}

/** The two claims (D1312 ⑤). */
export interface OptionValuationSampleClaims {
  readonly moneyness: "inTheMoney" | "notInTheMoney";
  readonly timeValue: "hasTimeValue" | "noTimeValue";
}

/** The result's keys in its order; H and p have four places, the rest two. */
export interface OptionValuationExpectation {
  readonly status: "calculated";
  readonly upPrice: string;
  readonly downPrice: string;
  readonly upPayoff: string;
  readonly downPayoff: string;
  readonly hedgeRatio: string;
  readonly borrowing: string;
  readonly callValue: string;
  readonly upProbability: string;
  readonly putValue: string;
  readonly intrinsicValue: string;
  readonly timeValue: string;
  readonly claims: OptionValuationSampleClaims;
}

export interface OptionValuationContrast {
  readonly inputs: OptionValuationSampleInputs;
  readonly expected: OptionValuationExpectation;
}
export interface OptionValuationScenario extends OptionValuationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface OptionValuationIssueCase {
  readonly inputs: OptionValuationSampleInputs;
  readonly issues: readonly string[];
}

// MA-31 (FAMA-72, D1290): the stock valuation sample shape. Amounts are yuan and rates
// percentages with at most two places, all as text. The textbook layer cannot import contracts,
// so these mirror contracts/stock-valuation-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the four inputs, in Tab order. */
export interface StockValuationSampleInputs {
  readonly dividend: string;
  readonly growthRate: string;
  readonly requiredReturn: string;
  readonly price: string;
}

/** The two claims (D1290 ⑤). */
export interface StockValuationSampleClaims {
  readonly growth: "zero" | "constant";
  readonly decision: "worth" | "notWorth" | "equal";
}

/** The result's keys in its order; only D is signed. */
export interface StockValuationExpectation {
  readonly status: "calculated";
  readonly nextDividend: string;
  readonly shareValue: string;
  readonly valueLessPrice: string;
  readonly claims: StockValuationSampleClaims;
}

export interface StockValuationContrast {
  readonly inputs: StockValuationSampleInputs;
  readonly expected: StockValuationExpectation;
}
export interface StockValuationScenario extends StockValuationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface StockValuationIssueCase {
  readonly inputs: StockValuationSampleInputs;
  readonly issues: readonly string[];
}

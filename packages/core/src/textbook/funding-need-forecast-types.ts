// MA-29 (FAMA-70, D1278): the funding-need forecast sample shape. Amounts are yuan and ratios
// percentages, with at most two places, as text. The textbook layer cannot import contracts, so
// these mirror contracts/funding-need-forecast-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the seven inputs, in Tab order. */
export interface FundingNeedForecastSampleInputs {
  readonly baseSales: string;
  readonly forecastSales: string;
  readonly operatingAssets: string;
  readonly operatingLiabilities: string;
  readonly netProfitMargin: string;
  readonly payoutRatio: string;
  readonly financialAssets: string;
}

/** The three claims (D1278 ④, D1288). */
export interface FundingNeedForecastSampleClaims {
  readonly sales: "increase" | "decrease" | "unchanged";
  readonly financing: "need" | "surplus" | "none";
  readonly offsets: "present" | "absent";
}

/** The result's keys in its order; every amount is signed except RE. */
export interface FundingNeedForecastExpectation {
  readonly status: "calculated";
  readonly salesChange: string;
  readonly operatingAssetIncrease: string;
  readonly operatingLiabilityIncrease: string;
  readonly totalFinancingNeed: string;
  readonly retainedEarningsIncrease: string;
  readonly externalFinancing: string;
  readonly claims: FundingNeedForecastSampleClaims;
}

export interface FundingNeedForecastContrast {
  readonly inputs: FundingNeedForecastSampleInputs;
  readonly expected: FundingNeedForecastExpectation;
}
export interface FundingNeedForecastScenario extends FundingNeedForecastContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error or whole-set case: the inputs and every issue they raise, in order. */
export interface FundingNeedForecastIssueCase {
  readonly inputs: FundingNeedForecastSampleInputs;
  readonly issues: readonly string[];
}

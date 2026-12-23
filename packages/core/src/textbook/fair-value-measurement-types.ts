// FA-40 (FAMA-82, D1321): the fair value measurement sample shape. Amounts are yuan as text with
// at most two places; the principal market is "none", "A" or "B". The textbook layer cannot
// import contracts, so these mirror contracts/fair-value-measurement-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the seven inputs, in Tab order. */
export interface FairValueMeasurementSampleInputs {
  readonly principalMarket: string;
  readonly priceA: string;
  readonly transactionCostA: string;
  readonly transportCostA: string;
  readonly priceB: string;
  readonly transactionCostB: string;
  readonly transportCostB: string;
}

/** The one claim (D1321 ⑤). */
export type FairValueMeasurementSampleBasis =
  | "principal"
  | "principalOverAdvantageous"
  | "mostAdvantageous"
  | "mostAdvantageousNotHighest";

/** The result's keys in its order, each amount to two places. */
export interface FairValueMeasurementExpectation {
  readonly status: "calculated";
  readonly netA: string;
  readonly netB: string;
  readonly priceLessTransportA: string;
  readonly priceLessTransportB: string;
  readonly fairValue: string;
  readonly market: "A" | "B";
  readonly claims: { readonly basis: FairValueMeasurementSampleBasis };
}

export interface FairValueMeasurementContrast {
  readonly inputs: FairValueMeasurementSampleInputs;
  readonly expected: FairValueMeasurementExpectation;
}
export interface FairValueMeasurementScenario extends FairValueMeasurementContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface FairValueMeasurementIssueCase {
  readonly inputs: FairValueMeasurementSampleInputs;
  readonly issues: readonly string[];
}

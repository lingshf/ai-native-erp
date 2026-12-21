// MA-36 (FAMA-80, D1316): the sustainable growth sample shape. Percentages and multiples are
// text with at most two places. The textbook layer cannot import contracts, so these mirror
// contracts/sustainable-growth-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the five inputs, in Tab order. */
export interface SustainableGrowthSampleInputs {
  readonly profitMargin: string;
  readonly assetTurnover: string;
  readonly equityMultiplier: string;
  readonly retentionRatio: string;
  readonly plannedGrowth: string;
}

/** The one claim (D1316 ⑤). */
export type SustainableGrowthSampleGap = "within" | "retentionCloses" | "retentionCannotClose";

/** The result's keys in its order, each a percentage to two places without "%". */
export interface SustainableGrowthExpectation {
  readonly status: "calculated";
  readonly returnOnEquity: string;
  readonly sustainableGrowth: string;
  readonly requiredRetention: string;
  readonly claims: { readonly gap: SustainableGrowthSampleGap };
}

export interface SustainableGrowthContrast {
  readonly inputs: SustainableGrowthSampleInputs;
  readonly expected: SustainableGrowthExpectation;
}
export interface SustainableGrowthScenario extends SustainableGrowthContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface SustainableGrowthIssueCase {
  readonly inputs: SustainableGrowthSampleInputs;
  readonly issues: readonly string[];
}

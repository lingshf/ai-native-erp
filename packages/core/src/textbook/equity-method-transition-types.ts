// FA-42 (FAMA-86, D1331): the cost-to-equity-method sample shape. Amounts are yuan as text with at
// most two places; percentages are percentages. The textbook layer cannot import contracts, so
// these mirror contracts/equity-method-transition-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the ten inputs, in Tab order. */
export interface EquityMethodTransitionSampleInputs {
  readonly originalCost: string;
  readonly originalPercent: string;
  readonly acquisitionFairNetAssets: string;
  readonly disposedPercent: string;
  readonly disposalProceeds: string;
  readonly priorProfit: string;
  readonly priorDividends: string;
  readonly currentProfit: string;
  readonly ociChange: string;
  readonly reserveRate: string;
}

/** The two claims (D1331 ⑤). */
export interface EquityMethodTransitionSampleClaims {
  readonly initialDifference: "goodwill" | "bargain" | "none";
  readonly disposal: "gain" | "loss" | "none";
}

/** The result's keys in its order, each figure signed and to two places. */
export interface EquityMethodTransitionExpectation {
  readonly status: "calculated";
  readonly remainingPercent: string;
  readonly disposedCarryingAmount: string;
  readonly disposalGain: string;
  readonly remainingCost: string;
  readonly retainedFairShare: string;
  readonly costLessShare: string;
  readonly costAdjustment: string;
  readonly priorShare: string;
  readonly currentShare: string;
  readonly ociShare: string;
  readonly adjustedCarryingAmount: string;
  readonly retainedEarningsAdjustment: string;
  readonly surplusReserve: string;
  readonly undistributedProfit: string;
  readonly investmentIncome: string;
  readonly claims: EquityMethodTransitionSampleClaims;
}

export interface EquityMethodTransitionContrast {
  readonly inputs: EquityMethodTransitionSampleInputs;
  readonly expected: EquityMethodTransitionExpectation;
}
export interface EquityMethodTransitionScenario extends EquityMethodTransitionContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface EquityMethodTransitionIssueCase {
  readonly inputs: EquityMethodTransitionSampleInputs;
  readonly issues: readonly string[];
}

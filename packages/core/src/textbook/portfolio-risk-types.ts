// MA-38 (FAMA-83, D1322): the two-security portfolio sample shape. Percentages and the
// correlation are text with at most two places; only the correlation may carry a "-". The
// textbook layer cannot import contracts, so these mirror contracts/portfolio-risk-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the six inputs, in Tab order. */
export interface PortfolioRiskSampleInputs {
  readonly returnA: string;
  readonly stdDevA: string;
  readonly returnB: string;
  readonly stdDevB: string;
  readonly weightA: string;
  readonly correlation: string;
}

/** The one claim (D1322 ④). */
export type PortfolioRiskSampleChoice = "noReduction" | "belowLowerAsset" | "belowWeightedAverage";

/** The result's keys in its order, each a percentage to two places without "%". */
export interface PortfolioRiskExpectation {
  readonly status: "calculated";
  readonly weightB: string;
  readonly portfolioReturn: string;
  readonly portfolioStdDev: string;
  readonly weightedStdDev: string;
  readonly claims: { readonly diversification: PortfolioRiskSampleChoice };
}

export interface PortfolioRiskContrast {
  readonly inputs: PortfolioRiskSampleInputs;
  readonly expected: PortfolioRiskExpectation;
}
export interface PortfolioRiskScenario extends PortfolioRiskContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface PortfolioRiskIssueCase {
  readonly inputs: PortfolioRiskSampleInputs;
  readonly issues: readonly string[];
}

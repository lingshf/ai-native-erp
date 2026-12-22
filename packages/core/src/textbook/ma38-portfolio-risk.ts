// MA-38 (FAMA-83, D1322): the risk and return of a two-security portfolio. A expects 10% with a
// 12% standard deviation, B 18% with 20%, their correlation is 0.20 and half is invested in
// each. The portfolio expects 14.00%; its standard deviation is √160 = 12.65%, below the 16.00%
// weighted average but not below A's 12.00%, so it spreads part of the risk. The PO's own data
// in the style of textbook examples; every expected value is a hand-calculated constant checked
// by an exact-fraction script (design/tasks/FAMA-83-evidence), never computed by the system
// under test.
import type {
  PortfolioRiskContrast,
  PortfolioRiskExpectation,
  PortfolioRiskIssueCase,
  PortfolioRiskSampleChoice,
  PortfolioRiskSampleInputs,
  PortfolioRiskScenario,
} from "./portfolio-risk-types.ts";

export const ma38Inputs = {
  returnA: "10.00",
  stdDevA: "12.00",
  returnB: "18.00",
  stdDevB: "20.00",
  weightA: "50.00",
  correlation: "0.20",
} as const satisfies PortfolioRiskSampleInputs;

export type Ma38Change = Partial<PortfolioRiskSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa38(change: Ma38Change): PortfolioRiskSampleInputs {
  return { ...ma38Inputs, ...change };
}

/** wB, Rp, σp and σ̄, the task book's column order. */
export type Ma38Figures = readonly [string, string, string, string];

/** A result from its four figures and its claim. */
export function ma38Expectation(
  [weightB, portfolioReturn, portfolioStdDev, weightedStdDev]: Ma38Figures,
  diversification: PortfolioRiskSampleChoice,
): PortfolioRiskExpectation {
  return {
    status: "calculated",
    weightB,
    portfolioReturn,
    portfolioStdDev,
    weightedStdDev,
    claims: { diversification },
  };
}

/** One contrast: the change, its figures and its claim. */
export const ma38Contrast = (
  change: Ma38Change,
  figures: Ma38Figures,
  diversification: PortfolioRiskSampleChoice,
): PortfolioRiskContrast => ({
  inputs: withMa38(change),
  expected: ma38Expectation(figures, diversification),
});

export const ma38PortfolioRisk: PortfolioRiskScenario = {
  id: "MA-38",
  title: "投资组合的风险与报酬 / Portfolio risk and return",
  source: "自编，仿教材例题风格",
  // The first sample of its own chapter, so it opens a new MA group (D1322 ①).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["价值评估基础"] }],
  inputs: ma38Inputs,
  expected: ma38Expectation(["50.00", "14.00", "12.65", "16.00"], "belowWeightedAverage"),
};

/** 21 characters: one past the length rule. */
const twentyOne = "20.00".padStart(21, "0");

/** Cases n1–n4, n2′ and more: the inputs and every field issue they raise, in Tab order. */
export const ma38FieldErrors: readonly PortfolioRiskIssueCase[] = [
  { inputs: withMa38({ correlation: "1.01" }), issues: ["correlation out_of_range"] },
  { inputs: withMa38({ correlation: "+0.5" }), issues: ["correlation invalid"] },
  { inputs: withMa38({ returnA: "-0" }), issues: ["returnA invalid"] },
  { inputs: withMa38({ weightA: "50%" }), issues: ["weightA invalid"] },
  { inputs: withMa38({ stdDevB: "" }), issues: ["stdDevB required"] },
  { inputs: withMa38({ correlation: "-1.01" }), issues: ["correlation out_of_range"] },
  { inputs: withMa38({ correlation: "--1" }), issues: ["correlation invalid"] },
  { inputs: withMa38({ correlation: "0.201" }), issues: ["correlation invalid"] },
  { inputs: withMa38({ weightA: "100.01" }), issues: ["weightA out_of_range"] },
  { inputs: withMa38({ stdDevA: twentyOne }), issues: ["stdDevA invalid"] },
  {
    inputs: withMa38({ returnA: "", weightA: "50%", correlation: "1.01" }),
    issues: ["returnA required", "weightA invalid", "correlation out_of_range"],
  },
];

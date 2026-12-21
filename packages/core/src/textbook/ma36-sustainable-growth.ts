// MA-36 (FAMA-80, D1316): the sustainable growth rate on closing equity against planned growth.
// 甲公司's net profit margin is 10%, its asset turnover 1.00 and equity multiplier 2.00 on closing
// balances, and it retains 40% of profit: return on equity is 20.00% and the sustainable growth
// rate 20% × 40% ÷ (1 − 20% × 40%) = 8.70%. A planned growth of 12% exceeds it; with the other
// ratios unchanged, retention must rise to 53.57%. The PO's own data in the style of textbook
// examples; every expected value is a hand-calculated constant checked by an exact-fraction
// script (design/tasks/FAMA-80-evidence), never computed by the system under test.
import type {
  SustainableGrowthContrast,
  SustainableGrowthExpectation,
  SustainableGrowthIssueCase,
  SustainableGrowthSampleGap,
  SustainableGrowthSampleInputs,
  SustainableGrowthScenario,
} from "./sustainable-growth-types.ts";

export const ma36Inputs = {
  profitMargin: "10.00",
  assetTurnover: "1.00",
  equityMultiplier: "2.00",
  retentionRatio: "40.00",
  plannedGrowth: "12.00",
} as const satisfies SustainableGrowthSampleInputs;

export type Ma36Change = Partial<SustainableGrowthSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa36(change: Ma36Change): SustainableGrowthSampleInputs {
  return { ...ma36Inputs, ...change };
}

/** ROE, g and the required retention ratio, the task book's column order. */
export type Ma36Rates = readonly [string, string, string];

/** A result from its three rates and its claim. */
export function ma36Expectation(
  [returnOnEquity, sustainableGrowth, requiredRetention]: Ma36Rates,
  gap: SustainableGrowthSampleGap,
): SustainableGrowthExpectation {
  return {
    status: "calculated",
    returnOnEquity,
    sustainableGrowth,
    requiredRetention,
    claims: { gap },
  };
}

/** One contrast: the change, its rates and its claim. */
export const ma36Contrast = (
  change: Ma36Change,
  rates: Ma36Rates,
  gap: SustainableGrowthSampleGap,
): SustainableGrowthContrast => ({
  inputs: withMa36(change),
  expected: ma36Expectation(rates, gap),
});

export const ma36SustainableGrowth: SustainableGrowthScenario = {
  id: "MA-36",
  title: "可持续增长率 / Sustainable growth rate",
  source: "自编，仿教材例题风格",
  // MA-29's chapter, so the sample joins its group after MA-29 (D1316 ①).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["财务报表分析和财务预测"] }],
  inputs: ma36Inputs,
  expected: ma36Expectation(["20.00", "8.70", "53.57"], "retentionCloses"),
};

/** 21 characters: one past the length rule. */
const twentyOne = "40.00".padStart(21, "0");

/** Cases n1–n4 and more: the inputs and every field issue they raise, in Tab order. */
export const ma36FieldErrors: readonly SustainableGrowthIssueCase[] = [
  { inputs: withMa36({ equityMultiplier: "0.99" }), issues: ["equityMultiplier out_of_range"] },
  { inputs: withMa36({ profitMargin: "0" }), issues: ["profitMargin out_of_range"] },
  { inputs: withMa36({ retentionRatio: "40%" }), issues: ["retentionRatio invalid"] },
  { inputs: withMa36({ retentionRatio: "" }), issues: ["retentionRatio required"] },
  { inputs: withMa36({ assetTurnover: "0" }), issues: ["assetTurnover out_of_range"] },
  { inputs: withMa36({ assetTurnover: "100.01" }), issues: ["assetTurnover out_of_range"] },
  { inputs: withMa36({ profitMargin: "100.01" }), issues: ["profitMargin out_of_range"] },
  { inputs: withMa36({ retentionRatio: "100.01" }), issues: ["retentionRatio out_of_range"] },
  { inputs: withMa36({ plannedGrowth: "100.01" }), issues: ["plannedGrowth out_of_range"] },
  { inputs: withMa36({ plannedGrowth: "12.001" }), issues: ["plannedGrowth invalid"] },
  { inputs: withMa36({ plannedGrowth: "-0" }), issues: ["plannedGrowth invalid"] },
  { inputs: withMa36({ retentionRatio: twentyOne }), issues: ["retentionRatio invalid"] },
  // With a field issue the whole-set rule is not judged.
  {
    inputs: withMa36({ profitMargin: "50", retentionRatio: "100", plannedGrowth: "" }),
    issues: ["plannedGrowth required"],
  },
  {
    inputs: withMa36({ profitMargin: "", equityMultiplier: "0.99", retentionRatio: "40%" }),
    issues: ["profitMargin required", "equityMultiplier out_of_range", "retentionRatio invalid"],
  },
];

/** Case f: return on equity × retention at 100% or above breaks the whole-set rule. */
export const ma36RuleBreaks: readonly SustainableGrowthIssueCase[] = [
  {
    inputs: withMa36({ profitMargin: "50", retentionRatio: "100" }),
    issues: ["retained_roe_not_below_one"],
  },
  {
    inputs: withMa36({ profitMargin: "100", assetTurnover: "100", retentionRatio: "1" }),
    issues: ["retained_roe_not_below_one"],
  },
];

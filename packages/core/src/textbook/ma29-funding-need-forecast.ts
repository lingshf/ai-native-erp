// MA-29 (FAMA-70, D1278): the funding need forecast by the percentage of sales. 甲公司's sales
// were 10,000,000.00 last year with operating assets of 6,000,000.00 and operating liabilities
// of 2,000,000.00; forecast sales are 12,000,000.00. The 2,000,000.00 rise needs 1,200,000.00 of
// operating assets less 400,000.00 of liabilities: a total need of 800,000.00. Available
// financial assets of 100,000.00 and a retained earnings increase of 360,000.00 (5% margin, 40%
// payout) leave 340,000.00 to raise externally. The PO's own data in the style of textbook
// examples; every expected value is a hand-calculated constant checked by an integer-cent script
// (design/tasks/FAMA-70-evidence), never computed by the system under test.
import type {
  FundingNeedForecastContrast,
  FundingNeedForecastExpectation,
  FundingNeedForecastIssueCase,
  FundingNeedForecastSampleClaims,
  FundingNeedForecastSampleInputs,
  FundingNeedForecastScenario,
} from "./funding-need-forecast-types.ts";

export const ma29Inputs = {
  baseSales: "10000000.00",
  forecastSales: "12000000.00",
  operatingAssets: "6000000.00",
  operatingLiabilities: "2000000.00",
  netProfitMargin: "5.00",
  payoutRatio: "40.00",
  financialAssets: "100000.00",
} as const satisfies FundingNeedForecastSampleInputs;

export type Ma29Change = Partial<FundingNeedForecastSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa29(change: Ma29Change): FundingNeedForecastSampleInputs {
  return { ...ma29Inputs, ...change };
}

/** ΔS, ΔA, ΔL, N, RE and E, in the result's order. */
export type Ma29Figures = readonly [string, string, string, string, string, string];
/** The sales, financing and offsets claims, in that order. */
export type Ma29Claims = readonly [
  FundingNeedForecastSampleClaims["sales"],
  FundingNeedForecastSampleClaims["financing"],
  FundingNeedForecastSampleClaims["offsets"],
];

/** A result from its six figures and its three claims. */
export function ma29Expectation(
  [salesChange, assets, liabilities, need, retained, external]: Ma29Figures,
  [sales, financing, offsets]: Ma29Claims,
): FundingNeedForecastExpectation {
  return {
    status: "calculated",
    salesChange,
    operatingAssetIncrease: assets,
    operatingLiabilityIncrease: liabilities,
    totalFinancingNeed: need,
    retainedEarningsIncrease: retained,
    externalFinancing: external,
    claims: { sales, financing, offsets },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma29Contrast = (
  change: Ma29Change,
  figures: Ma29Figures,
  claims: Ma29Claims,
): FundingNeedForecastContrast => ({
  inputs: withMa29(change),
  expected: ma29Expectation(figures, claims),
});

export const ma29FundingNeedForecast: FundingNeedForecastScenario = {
  id: "MA-29",
  title: "资金需要量预测 / Funding need forecast",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["财务报表分析和财务预测"] }],
  inputs: ma29Inputs,
  expected: ma29Expectation(
    ["2000000.00", "1200000.00", "400000.00", "800000.00", "360000.00", "340000.00"],
    ["increase", "need", "present"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma29FieldErrors: readonly FundingNeedForecastIssueCase[] = [
  { inputs: withMa29({ baseSales: "" }), issues: ["baseSales required"] },
  { inputs: withMa29({ baseSales: "0" }), issues: ["baseSales out_of_range"] },
  { inputs: withMa29({ financialAssets: "1000000000" }), issues: ["financialAssets out_of_range"] },
  { inputs: withMa29({ netProfitMargin: "100.01" }), issues: ["netProfitMargin out_of_range"] },
  { inputs: withMa29({ financialAssets: "-0.01" }), issues: ["financialAssets out_of_range"] },
  { inputs: withMa29({ operatingAssets: "6000000.001" }), issues: ["operatingAssets invalid"] },
  {
    inputs: withMa29({ operatingAssets: "000000006000000.00000" }),
    issues: ["operatingAssets invalid"],
  },
];

/** Case n4: forecast sales one cent above twice base sales break the whole-set rule. */
export const ma29RuleBreaks: readonly FundingNeedForecastIssueCase[] = [
  { inputs: withMa29({ forecastSales: "20000000.01" }), issues: ["growth_too_large"] },
];

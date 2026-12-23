// MA-41 (FAMA-89, D1337): managerial statement analysis by the improved DuPont system and chain
// substitution. Prior year: revenue 6,000,000, after-tax operating profit 360,000, after-tax
// interest 48,000, net operating assets 2,400,000, net debt 800,000; this year 7,560,000 /
// 378,000 / 84,000 / 2,700,000 / 1,200,000. ROE moves from 19.50% to 19.60%: RNOA falls 1.50
// points and the interest rate 0.50, but leverage (0.50 → 0.80) adds 2.10, the largest effect.
// The PO's own data in the style of textbook examples; every expected value is a constant checked
// by the exact-fraction script design/tasks/FAMA-89-evidence/recompute-fama89.py, never computed
// by the system under test.
import type {
  ManagerialStatementAnalysisContrast,
  ManagerialStatementAnalysisExpectation,
  ManagerialStatementAnalysisIssueCase,
  ManagerialStatementAnalysisSampleClaims,
  ManagerialStatementAnalysisSampleInputs,
  ManagerialStatementAnalysisSampleYear,
  ManagerialStatementAnalysisScenario,
} from "./managerial-statement-analysis-types.ts";

export const ma41Inputs = {
  priorRevenue: "6000000",
  priorOperatingProfit: "360000",
  priorInterest: "48000",
  priorNetOperatingAssets: "2400000",
  priorNetDebt: "800000",
  currentRevenue: "7560000",
  currentOperatingProfit: "378000",
  currentInterest: "84000",
  currentNetOperatingAssets: "2700000",
  currentNetDebt: "1200000",
} as const satisfies ManagerialStatementAnalysisSampleInputs;

export type Ma41Change = Partial<ManagerialStatementAnalysisSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa41(change: Ma41Change): ManagerialStatementAnalysisSampleInputs {
  return { ...ma41Inputs, ...change };
}

/** E, N, PM, AT, RNOA, i, s, L, c and ROE: equity, net profit, then the DuPont table's order. */
export type Ma41Year = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];
/** F1 and F2, the substitution table's two middle steps. */
export type Ma41Steps = readonly [string, string];
/** e1, e2, e3 and the change in ROE, in percentage points. */
export type Ma41Effects = readonly [string, string, string, string];

/** One year's shown values from its row. */
export function ma41Year([
  equity,
  netProfit,
  operatingMargin,
  turnover,
  returnOnNetOperatingAssets,
  interestRate,
  spread,
  leverage,
  leverageContribution,
  returnOnEquity,
]: Ma41Year): ManagerialStatementAnalysisSampleYear {
  return {
    equity,
    netProfit,
    operatingMargin,
    turnover,
    returnOnNetOperatingAssets,
    interestRate,
    spread,
    leverage,
    leverageContribution,
    returnOnEquity,
  };
}

/** The sample's prior year, which every contrast but w keeps. */
export const ma41PriorYear: Ma41Year = [
  "1600000.00",
  "312000.00",
  "6.00",
  "2.50",
  "15.00",
  "6.00",
  "9.00",
  "0.50",
  "4.50",
  "19.50",
];

export const ma41Claims = (
  spread: ManagerialStatementAnalysisSampleClaims["spread"],
  mainDriver: ManagerialStatementAnalysisSampleClaims["mainDriver"],
): ManagerialStatementAnalysisSampleClaims => ({ spread, mainDriver });

/** A result from both years' rows, the two middle steps, the effects and the claims. */
export function ma41Expectation(
  current: Ma41Year,
  [afterOperating, afterInterestRate]: Ma41Steps,
  [operating, interestRate, leverage, total]: Ma41Effects,
  claims: ManagerialStatementAnalysisSampleClaims,
  prior: Ma41Year = ma41PriorYear,
): ManagerialStatementAnalysisExpectation {
  return {
    prior: ma41Year(prior),
    current: ma41Year(current),
    steps: { afterOperating, afterInterestRate },
    effects: { operating, interestRate, leverage, total },
    claims,
  };
}

/** One contrast: the change, this year's row, the steps, the effects and the claims. */
export const ma41Contrast = (
  change: Ma41Change,
  current: Ma41Year,
  steps: Ma41Steps,
  effects: Ma41Effects,
  claims: ManagerialStatementAnalysisSampleClaims,
  prior?: Ma41Year,
): ManagerialStatementAnalysisContrast => ({
  inputs: withMa41(change),
  expected: ma41Expectation(current, steps, effects, claims, prior),
});

export const ma41ManagerialStatementAnalysis: ManagerialStatementAnalysisScenario = {
  id: "MA-41",
  title: "管理用财务报表分析 / Managerial statement analysis",
  source: "自编，仿教材例题风格",
  // MA-29's and MA-36's chapter, so the sample joins their group after MA-36 (D1337).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["财务报表分析和财务预测"] }],
  inputs: ma41Inputs,
  expected: ma41Expectation(
    ["1500000.00", "294000.00", "5.00", "2.80", "14.00", "7.00", "7.00", "0.80", "5.60", "19.60"],
    ["18.00", "17.50"],
    ["-1.50", "-0.50", "2.10", "0.10"],
    ma41Claims("positive", "leverage"),
  ),
};

/** Cases n1–n8: the inputs and every field issue they raise, in Tab order. */
export const ma41FieldErrors: readonly ManagerialStatementAnalysisIssueCase[] = [
  { inputs: withMa41({ priorRevenue: "" }), issues: ["priorRevenue required"] },
  { inputs: withMa41({ priorRevenue: "   " }), issues: ["priorRevenue required"] },
  { inputs: withMa41({ currentInterest: "-1" }), issues: ["currentInterest invalid"] },
  { inputs: withMa41({ currentNetDebt: "1.234" }), issues: ["currentNetDebt invalid"] },
  { inputs: withMa41({ priorOperatingProfit: "1e3" }), issues: ["priorOperatingProfit invalid"] },
  { inputs: withMa41({ currentRevenue: "1".repeat(21) }), issues: ["currentRevenue invalid"] },
  { inputs: withMa41({ currentNetDebt: "0" }), issues: ["currentNetDebt out_of_range"] },
  {
    inputs: withMa41({ priorNetOperatingAssets: "1000000000" }),
    issues: ["priorNetOperatingAssets out_of_range"],
  },
];

/** Cases x1, x1′, x2, x2″, x3, x3″ and x1+x2: each breaks a whole-set rule; the first is reported. */
export const ma41RuleBreaks: readonly ManagerialStatementAnalysisIssueCase[] = [
  { inputs: withMa41({ priorNetDebt: "2400000" }), issues: ["equity_not_positive"] },
  { inputs: withMa41({ priorNetDebt: "2399999.99" }), issues: ["times_over_hundred"] },
  { inputs: withMa41({ currentInterest: "1200000.01" }), issues: ["rate_over_hundred"] },
  { inputs: withMa41({ currentOperatingProfit: "7560000.01" }), issues: ["rate_over_hundred"] },
  { inputs: withMa41({ currentNetDebt: "2673267.33" }), issues: ["times_over_hundred"] },
  { inputs: withMa41({ currentRevenue: "270000000.01" }), issues: ["times_over_hundred"] },
  {
    inputs: withMa41({ priorNetDebt: "2400000", currentInterest: "1200000.01" }),
    issues: ["equity_not_positive"],
  },
];

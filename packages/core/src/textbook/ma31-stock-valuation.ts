// MA-31 (FAMA-72, D1290): share valuation under zero or constant dividend growth. 甲公司
// considers 乙公司's shares: the latest dividend was 2.00 a share and is expected to grow 5% a
// year, 甲公司 requires a 10% return and the price is 40.00. Next year's dividend is 2.10 and the
// share is worth 2.10 / (10% − 5%) = 42.00, 2.00 above the price, so it is worth buying. The PO's
// own data in the style of textbook examples; every expected value is a hand-calculated constant
// checked by an integer-cent script (design/tasks/FAMA-72-evidence), never computed by the system
// under test.
import type {
  StockValuationContrast,
  StockValuationExpectation,
  StockValuationIssueCase,
  StockValuationSampleClaims,
  StockValuationSampleInputs,
  StockValuationScenario,
} from "./stock-valuation-types.ts";

export const ma31Inputs = {
  dividend: "2.00",
  growthRate: "5.00",
  requiredReturn: "10.00",
  price: "40.00",
} as const satisfies StockValuationSampleInputs;

export type Ma31Change = Partial<StockValuationSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa31(change: Ma31Change): StockValuationSampleInputs {
  return { ...ma31Inputs, ...change };
}

/** D1, V and D, in the result's order. */
export type Ma31Figures = readonly [string, string, string];
/** The growth and decision claims, in that order. */
export type Ma31Claims = readonly [
  StockValuationSampleClaims["growth"],
  StockValuationSampleClaims["decision"],
];

/** A result from its three figures and its two claims. */
export function ma31Expectation(
  [nextDividend, shareValue, valueLessPrice]: Ma31Figures,
  [growth, decision]: Ma31Claims,
): StockValuationExpectation {
  return {
    status: "calculated",
    nextDividend,
    shareValue,
    valueLessPrice,
    claims: { growth, decision },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma31Contrast = (
  change: Ma31Change,
  figures: Ma31Figures,
  claims: Ma31Claims,
): StockValuationContrast => ({
  inputs: withMa31(change),
  expected: ma31Expectation(figures, claims),
});

export const ma31StockValuation: StockValuationScenario = {
  id: "MA-31",
  title: "股票价值评估 / Stock valuation",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["债券、股票价值评估"] }],
  inputs: ma31Inputs,
  expected: ma31Expectation(["2.10", "42.00", "2.00"], ["constant", "worth"]),
};

/** 21 characters: one past the length rule. */
const twentyOne = "000000000000000040.00";

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma31FieldErrors: readonly StockValuationIssueCase[] = [
  { inputs: withMa31({ dividend: "" }), issues: ["dividend required"] },
  { inputs: withMa31({ dividend: "0" }), issues: ["dividend out_of_range"] },
  { inputs: withMa31({ dividend: "1000000" }), issues: ["dividend out_of_range"] },
  { inputs: withMa31({ growthRate: "-0.01" }), issues: ["growthRate out_of_range"] },
  { inputs: withMa31({ growthRate: "50.01" }), issues: ["growthRate out_of_range"] },
  { inputs: withMa31({ requiredReturn: "0" }), issues: ["requiredReturn out_of_range"] },
  { inputs: withMa31({ requiredReturn: "100.01" }), issues: ["requiredReturn out_of_range"] },
  { inputs: withMa31({ price: "0" }), issues: ["price out_of_range"] },
  { inputs: withMa31({ dividend: "2.001" }), issues: ["dividend invalid"] },
  { inputs: withMa31({ growthRate: "5%" }), issues: ["growthRate invalid"] },
  { inputs: withMa31({ price: twentyOne }), issues: ["price invalid"] },
];

/** Case n4: a required return not above the growth rate breaks the whole-set rule. */
export const ma31RuleBreaks: readonly StockValuationIssueCase[] = [
  { inputs: withMa31({ growthRate: "10" }), issues: ["growth_not_below_return"] },
  { inputs: withMa31({ growthRate: "12" }), issues: ["growth_not_below_return"] },
];

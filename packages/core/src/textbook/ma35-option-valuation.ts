// MA-35 (FAMA-78, D1312): a one-period binomial valuation of a European call on a stock, and the
// put by put-call parity. 甲公司's stock is 60 today; over one period it rises 25% or falls 20%;
// the strike is 62 and the one-period risk-free rate 3%. The stock ends at 75.00 or 48.00, so the
// call pays 13.00 or nothing: buy 0.4815 of a share and borrow 22.44, and the call is worth 6.45;
// the risk-neutral up probability is 0.5111 and the put is worth 6.65. Out of the money, the
// call's whole value is time value. The PO's own data in the style of textbook examples; every
// expected value is a hand-calculated constant checked by an exact-fraction script
// (design/tasks/FAMA-78-evidence), never computed by the system under test.
import type {
  OptionValuationContrast,
  OptionValuationExpectation,
  OptionValuationIssueCase,
  OptionValuationSampleClaims,
  OptionValuationSampleInputs,
  OptionValuationScenario,
} from "./option-valuation-types.ts";

export const ma35Inputs = {
  stockPrice: "60.00",
  upMove: "25.00",
  downMove: "20.00",
  strikePrice: "62.00",
  riskFreeRate: "3.00",
} as const satisfies OptionValuationSampleInputs;

export type Ma35Change = Partial<OptionValuationSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa35(change: Ma35Change): OptionValuationSampleInputs {
  return { ...ma35Inputs, ...change };
}

/** H and p, the two four-place figures. */
export type Ma35Ratios = readonly [string, string];
/** Su, Sd, Cu, Cd, B, C, P, IV and TV, the task book's column order. */
export type Ma35Amounts = readonly [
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
/** The moneyness and time-value claims, in that order. */
export type Ma35Claims = readonly [
  OptionValuationSampleClaims["moneyness"],
  OptionValuationSampleClaims["timeValue"],
];

/** A result from its ratios, its nine amounts and its two claims. */
export function ma35Expectation(
  [hedgeRatio, upProbability]: Ma35Ratios,
  [
    upPrice,
    downPrice,
    upPayoff,
    downPayoff,
    borrowing,
    callValue,
    putValue,
    intrinsic,
    time,
  ]: Ma35Amounts,
  [moneyness, timeValue]: Ma35Claims,
): OptionValuationExpectation {
  return {
    status: "calculated",
    upPrice,
    downPrice,
    upPayoff,
    downPayoff,
    hedgeRatio,
    borrowing,
    callValue,
    upProbability,
    putValue,
    intrinsicValue: intrinsic,
    timeValue: time,
    claims: { moneyness, timeValue },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma35Contrast = (
  change: Ma35Change,
  ratios: Ma35Ratios,
  amounts: Ma35Amounts,
  claims: Ma35Claims,
): OptionValuationContrast => ({
  inputs: withMa35(change),
  expected: ma35Expectation(ratios, amounts, claims),
});

export const ma35OptionValuation: OptionValuationScenario = {
  id: "MA-35",
  title: "期权价值评估 / Option valuation",
  source: "自编，仿教材例题风格",
  // Its own chapter, so the sample opens the option valuation group (D1312 ①).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["期权价值评估"] }],
  inputs: ma35Inputs,
  expected: ma35Expectation(
    ["0.4815", "0.5111"],
    ["75.00", "48.00", "13.00", "0.00", "22.44", "6.45", "6.65", "0.00", "6.45"],
    ["notInTheMoney", "hasTimeValue"],
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "60.00".padStart(21, "0");

/** Cases n1–n3 and x′: the inputs and every field issue they raise, in Tab order. */
export const ma35FieldErrors: readonly OptionValuationIssueCase[] = [
  { inputs: withMa35({ stockPrice: "" }), issues: ["stockPrice required"] },
  { inputs: withMa35({ riskFreeRate: "" }), issues: ["riskFreeRate required"] },
  { inputs: withMa35({ stockPrice: "0" }), issues: ["stockPrice out_of_range"] },
  { inputs: withMa35({ stockPrice: "10000000" }), issues: ["stockPrice out_of_range"] },
  { inputs: withMa35({ upMove: "0" }), issues: ["upMove out_of_range"] },
  { inputs: withMa35({ upMove: "1000.01" }), issues: ["upMove out_of_range"] },
  { inputs: withMa35({ downMove: "100" }), issues: ["downMove out_of_range"] },
  { inputs: withMa35({ strikePrice: "0" }), issues: ["strikePrice out_of_range"] },
  { inputs: withMa35({ riskFreeRate: "100.01" }), issues: ["riskFreeRate out_of_range"] },
  { inputs: withMa35({ stockPrice: "60.001" }), issues: ["stockPrice invalid"] },
  { inputs: withMa35({ strikePrice: "62%" }), issues: ["strikePrice invalid"] },
  { inputs: withMa35({ riskFreeRate: "-0" }), issues: ["riskFreeRate invalid"] },
  { inputs: withMa35({ stockPrice: twentyOne }), issues: ["stockPrice invalid"] },
  // x′: with a field issue the whole-set rule is not judged.
  { inputs: withMa35({ riskFreeRate: "25", strikePrice: "" }), issues: ["strikePrice required"] },
  {
    inputs: withMa35({ stockPrice: "", downMove: "100", strikePrice: "62%" }),
    issues: ["stockPrice required", "downMove out_of_range", "strikePrice invalid"],
  },
];

/** Case x: a risk-free rate not below the up move breaks the whole-set rule. */
export const ma35RuleBreaks: readonly OptionValuationIssueCase[] = [
  { inputs: withMa35({ riskFreeRate: "25" }), issues: ["rate_not_below_up_move"] },
  { inputs: withMa35({ riskFreeRate: "100" }), issues: ["rate_not_below_up_move"] },
];

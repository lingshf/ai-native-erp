// FA-42 (FAMA-86, D1331): a parent holds 60% of a subsidiary bought for 6,000,000 when its
// identifiable net assets were worth 9,000,000 at fair value, sells 20% for 2,600,000 and keeps
// significant influence over the remaining 40%, which moves from the cost method to the equity
// method. The part sold carried 2,000,000, a 600,000 gain; the remaining 4,000,000 cost is above
// its 3,600,000 share of the acquisition-date fair net assets, 400,000 goodwill with no
// adjustment; 40% of the investee's 1,200,000 earlier profit less dividends, 500,000 profit this
// year and 200,000 OCI adjust the carrying amount to 4,760,000, and this year's investment income
// is 800,000. The PO's own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an integer-cent script (design/tasks/FAMA-86-evidence),
// never computed by the system under test.
import type {
  EquityMethodTransitionContrast,
  EquityMethodTransitionExpectation,
  EquityMethodTransitionIssueCase,
  EquityMethodTransitionSampleClaims,
  EquityMethodTransitionSampleInputs,
  EquityMethodTransitionScenario,
} from "./equity-method-transition-types.ts";

export const fa42Inputs = {
  originalCost: "6000000.00",
  originalPercent: "60.00",
  acquisitionFairNetAssets: "9000000.00",
  disposedPercent: "20.00",
  disposalProceeds: "2600000.00",
  priorProfit: "1500000.00",
  priorDividends: "300000.00",
  currentProfit: "500000.00",
  ociChange: "200000.00",
  reserveRate: "10.00",
} as const satisfies EquityMethodTransitionSampleInputs;

export type Fa42Change = Partial<EquityMethodTransitionSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa42(change: Fa42Change): EquityMethodTransitionSampleInputs {
  return { ...fa42Inputs, ...change };
}

/** DC and G: the disposed portion table. */
export type Fa42Disposal = readonly [string, string];
/** RC, RS, RC − RS and BA: the initial cost compared. */
export type Fa42InitialCost = readonly [string, string, string, string];
/** SP, SC, SO and AC: the retrospective adjustment and the adjusted carrying amount. */
export type Fa42Adjustment = readonly [string, string, string, string];
/** RE, SR, UP and IY: retained earnings and this year's investment income. */
export type Fa42Earnings = readonly [string, string, string, string];

/** The two claims, initial difference then disposal. */
export type Fa42Claims = readonly [
  EquityMethodTransitionSampleClaims["initialDifference"],
  EquityMethodTransitionSampleClaims["disposal"],
];

/** A result from the retained percentage, its four groups of figures, in order, and its claims. */
export function fa42Expectation(
  remainingPercent: string,
  [disposedCarryingAmount, disposalGain]: Fa42Disposal,
  [remainingCost, retainedFairShare, costLessShare, costAdjustment]: Fa42InitialCost,
  [priorShare, currentShare, ociShare, adjustedCarryingAmount]: Fa42Adjustment,
  [retainedEarningsAdjustment, surplusReserve, undistributedProfit, investmentIncome]: Fa42Earnings,
  [initialDifference, disposal]: Fa42Claims,
): EquityMethodTransitionExpectation {
  return {
    status: "calculated",
    remainingPercent,
    disposedCarryingAmount,
    disposalGain,
    remainingCost,
    retainedFairShare,
    costLessShare,
    costAdjustment,
    priorShare,
    currentShare,
    ociShare,
    adjustedCarryingAmount,
    retainedEarningsAdjustment,
    surplusReserve,
    undistributedProfit,
    investmentIncome,
    claims: { initialDifference, disposal },
  };
}

/** One contrast: the change and its expected result. */
export const fa42Contrast = (
  change: Fa42Change,
  expected: EquityMethodTransitionExpectation,
): EquityMethodTransitionContrast => ({ inputs: withFa42(change), expected });

export const fa42EquityMethodTransition: EquityMethodTransitionScenario = {
  id: "FA-42",
  title: "成本法转为权益法 / From cost method to equity method",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["长期股权投资"] }],
  inputs: fa42Inputs,
  expected: fa42Expectation(
    "40.00",
    ["2000000.00", "600000.00"],
    ["4000000.00", "3600000.00", "400000.00", "0.00"],
    ["480000.00", "200000.00", "80000.00", "4760000.00"],
    ["480000.00", "48000.00", "432000.00", "800000.00"],
    ["goodwill", "gain"],
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "2600000.00".padStart(21, "0");

/** Cases n1–n6 and the other field errors: the inputs and every issue they raise, in Tab order. */
export const fa42FieldErrors: readonly EquityMethodTransitionIssueCase[] = [
  // n1–n4 and n6, the task book's own (n5, "-0" profit, is valid: a contrast in the tests).
  { inputs: withFa42({ originalPercent: "50.00" }), issues: ["originalPercent out_of_range"] },
  { inputs: withFa42({ disposedPercent: "0" }), issues: ["disposedPercent out_of_range"] },
  { inputs: withFa42({ priorProfit: "1,500,000" }), issues: ["priorProfit invalid"] },
  { inputs: withFa42({ reserveRate: "" }), issues: ["reserveRate required"] },
  { inputs: withFa42({ disposalProceeds: "-1" }), issues: ["disposalProceeds invalid"] },
  { inputs: withFa42({ originalCost: "0" }), issues: ["originalCost out_of_range"] },
  { inputs: withFa42({ priorDividends: "-0" }), issues: ["priorDividends invalid"] },
  { inputs: withFa42({ ociChange: "1e3" }), issues: ["ociChange invalid"] },
  { inputs: withFa42({ currentProfit: "500000.005" }), issues: ["currentProfit invalid"] },
  { inputs: withFa42({ priorProfit: "-1000000000" }), issues: ["priorProfit out_of_range"] },
  { inputs: withFa42({ reserveRate: "100.01" }), issues: ["reserveRate out_of_range"] },
  { inputs: withFa42({ disposalProceeds: twentyOne }), issues: ["disposalProceeds invalid"] },
  // With a field issue the whole-set rules are not judged (pd 40.01 alone is r1).
  {
    inputs: withFa42({ disposedPercent: "40.01", reserveRate: "" }),
    issues: ["reserveRate required"],
  },
  {
    inputs: withFa42({ originalCost: "", disposedPercent: "100", ociChange: "200000元" }),
    issues: ["originalCost required", "disposedPercent out_of_range", "ociChange invalid"],
  },
];

/** Cases r1–r4: the whole-set rules, each reported alone. */
export const fa42RuleBreaks: readonly EquityMethodTransitionIssueCase[] = [
  { inputs: withFa42({ disposedPercent: "40.01" }), issues: ["remaining_below_influence"] },
  { inputs: withFa42({ originalPercent: "70.01" }), issues: ["remaining_still_control"] },
  { inputs: withFa42({ disposedPercent: "60" }), issues: ["remaining_below_influence"] },
  { inputs: withFa42({ priorProfit: "-10401000" }), issues: ["excess_loss"] },
  // Still control and an excess loss: only the first, still control, is reported.
  {
    inputs: withFa42({ originalPercent: "70.01", priorProfit: "-99999999" }),
    issues: ["remaining_still_control"],
  },
];

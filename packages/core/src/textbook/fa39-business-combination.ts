// FA-39 (FAMA-79, D1315): a business combination, a controlling interest bought for cash. 甲公司
// pays 9,000,000 from its bank account for 80% of 乙公司, whose book net assets are 8,000,000 and
// identifiable net assets at fair value 10,000,000; 甲公司's share premium is 500,000. Not under
// common control, the investment is carried at its 9,000,000 cost; the 8,000,000 share of the
// fair value leaves 1,000,000 of goodwill and 2,000,000 of non-controlling interest. The PO's own
// data in the style of textbook examples; every expected value is a hand-calculated constant
// checked by an integer-cent script (design/tasks/FAMA-79-evidence), never computed by the system
// under test.
import type {
  BusinessCombinationContrast,
  BusinessCombinationEntryExpectation,
  BusinessCombinationExpectation,
  BusinessCombinationIssueCase,
  BusinessCombinationSampleClaims,
  BusinessCombinationSampleInputs,
  BusinessCombinationScenario,
} from "./business-combination-types.ts";

export const fa39Inputs = {
  controlType: "nonCommon",
  consideration: "9000000.00",
  sharePercent: "80.00",
  bookNetAssets: "8000000.00",
  fairNetAssets: "10000000.00",
  sharePremium: "500000.00",
} as const satisfies BusinessCombinationSampleInputs;

export type Fa39Change = Partial<BusinessCombinationSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa39(change: Fa39Change): BusinessCombinationSampleInputs {
  return { ...fa39Inputs, ...change };
}

type Account = BusinessCombinationEntryExpectation["account"];
/** One debit line of the combination-date entry. */
export const fa39Debit = (
  account: Account,
  amount: string,
): BusinessCombinationEntryExpectation => ({
  side: "debit",
  account,
  amount,
});
/** One credit line of the combination-date entry. */
export const fa39Credit = (
  account: Account,
  amount: string,
): BusinessCombinationEntryExpectation => ({ side: "credit", account, amount });

type Consideration = BusinessCombinationSampleClaims["consideration"];
/** SF, GW, BG and NCI, in the result's order. */
export type Fa39NonCommonFigures = readonly [string, string, string, string];
/** SB, D, KR, RE and KA, in the result's order. */
export type Fa39CommonFigures = readonly [string, string, string, string, string];

const noFigures = {
  fairShare: null,
  goodwill: null,
  bargainGain: null,
  nonControllingInterest: null,
  bookShare: null,
  difference: null,
  premiumReduced: null,
  retainedReduced: null,
  premiumAdded: null,
} as const;

/** Not under common control: the four figures, the claim and the cost, debited and credited. */
export function fa39NonCommon(
  [fairShare, goodwill, bargainGain, nonControllingInterest]: Fa39NonCommonFigures,
  consideration: Consideration,
  cost: string,
): BusinessCombinationExpectation {
  return {
    status: "calculated",
    controlType: "nonCommon",
    ...noFigures,
    fairShare,
    goodwill,
    bargainGain,
    nonControllingInterest,
    entries: [fa39Debit("investment", cost), fa39Credit("cash", cost)],
    claims: { controlType: "nonCommon", consideration },
  };
}

/** Under common control: the five figures, the claim and the entry's lines. */
export function fa39Common(
  [bookShare, difference, premiumReduced, retainedReduced, premiumAdded]: Fa39CommonFigures,
  consideration: Consideration,
  entries: readonly BusinessCombinationEntryExpectation[],
): BusinessCombinationExpectation {
  return {
    status: "calculated",
    controlType: "common",
    ...noFigures,
    bookShare,
    difference,
    premiumReduced,
    retainedReduced,
    premiumAdded,
    entries,
    claims: { controlType: "common", consideration },
  };
}

/** One contrast: the change and its expected result. */
export const fa39Contrast = (
  change: Fa39Change,
  expected: BusinessCombinationExpectation,
): BusinessCombinationContrast => ({ inputs: withFa39(change), expected });

export const fa39BusinessCombination: BusinessCombinationScenario = {
  id: "FA-39",
  title: "企业合并 / Business combination",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["企业合并"] }],
  inputs: fa39Inputs,
  expected: fa39NonCommon(
    ["8000000.00", "1000000.00", "0.00", "2000000.00"],
    "exceeds",
    "9000000.00",
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "000000000009000000.00";

/** Cases n1–n4 and the other field errors: the inputs and every issue they raise, in Tab order. */
export const fa39FieldErrors: readonly BusinessCombinationIssueCase[] = [
  // n1–n4, the task book's own.
  { inputs: withFa39({ sharePercent: "50" }), issues: ["sharePercent out_of_range"] },
  { inputs: withFa39({ consideration: "0" }), issues: ["consideration out_of_range"] },
  { inputs: withFa39({ fairNetAssets: "10%" }), issues: ["fairNetAssets invalid"] },
  { inputs: withFa39({ fairNetAssets: "" }), issues: ["fairNetAssets required"] },
  { inputs: withFa39({ controlType: "" }), issues: ["controlType required"] },
  { inputs: withFa39({ controlType: "merger" }), issues: ["controlType invalid"] },
  { inputs: withFa39({ consideration: "" }), issues: ["consideration required"] },
  { inputs: withFa39({ sharePercent: "" }), issues: ["sharePercent required"] },
  { inputs: withFa39({ bookNetAssets: "" }), issues: ["bookNetAssets required"] },
  { inputs: withFa39({ sharePremium: "" }), issues: ["sharePremium required"] },
  { inputs: withFa39({ consideration: "1000000000" }), issues: ["consideration out_of_range"] },
  { inputs: withFa39({ sharePercent: "100.01" }), issues: ["sharePercent out_of_range"] },
  { inputs: withFa39({ bookNetAssets: "1000000000" }), issues: ["bookNetAssets out_of_range"] },
  { inputs: withFa39({ sharePremium: "-0" }), issues: ["sharePremium invalid"] },
  { inputs: withFa39({ consideration: "9000000.001" }), issues: ["consideration invalid"] },
  { inputs: withFa39({ consideration: twentyOne }), issues: ["consideration invalid"] },
  {
    inputs: withFa39({ controlType: "", sharePercent: "50", fairNetAssets: "" }),
    issues: ["controlType required", "sharePercent out_of_range", "fairNetAssets required"],
  },
];

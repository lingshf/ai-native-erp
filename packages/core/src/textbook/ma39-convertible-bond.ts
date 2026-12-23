// MA-39 (FAMA-85, D1327): convertible bond financing from the investor's side. A 1,000 bond issued
// at par pays 10% for ten years and converts into 40 shares now at 22, growing 6% a year; the
// issuer calls it at 1,050 at the end of year 8. The conversion value 1,402.59 is above the call
// price, so the investor converts; the investor's IRR, the pre-tax cost, is 13.14%, above the
// straight-bond rate 12% and below the pre-tax cost of equity 15% ÷ (1 − 25%) = 20%. The PO's own
// data in the style of textbook examples; every expected value is a constant checked by the
// exact-fraction script design/tasks/FAMA-85-evidence/recompute-fama85.py, never computed by the
// system under test.
import type {
  ConvertibleBondContrast,
  ConvertibleBondExpectation,
  ConvertibleBondIssueCase,
  ConvertibleBondSampleClaims,
  ConvertibleBondSampleInputs,
  ConvertibleBondScenario,
} from "./convertible-bond-types.ts";

export const ma39Inputs = {
  faceValue: "1000",
  issuePrice: "1000",
  couponRate: "10",
  term: "10",
  conversionRatio: "40",
  sharePrice: "22",
  growthRate: "6",
  callYear: "8",
  callPrice: "1050",
  straightRate: "12",
  taxRate: "25",
  equityCost: "15",
} as const satisfies ConvertibleBondSampleInputs;

export type Ma39Change = Partial<ConvertibleBondSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa39(change: Ma39Change): ConvertibleBondSampleInputs {
  return { ...ma39Inputs, ...change };
}

/** Ic, PB_k, CV_k, FV_k, X, the pre-tax cost and the pre-tax cost of equity, the result's order. */
export type Ma39Figures = readonly [string, string, string, string, string, string, string];

/** A result from its seven figures and its claims. */
export function ma39Expectation(
  [coupon, straight, conversion, floor, receives, preTaxCost, preTaxEquityCost]: Ma39Figures,
  claims: ConvertibleBondSampleClaims,
): ConvertibleBondExpectation {
  return {
    status: "calculated",
    coupon,
    straightValueAtCall: straight,
    conversionValueAtCall: conversion,
    floorValueAtCall: floor,
    investorReceives: receives,
    preTaxCost,
    preTaxEquityCost,
    claims,
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma39Contrast = (
  change: Ma39Change,
  figures: Ma39Figures,
  claims: ConvertibleBondSampleClaims,
): ConvertibleBondContrast => ({
  inputs: withMa39(change),
  expected: ma39Expectation(figures, claims),
});

export const ma39ConvertibleBond: ConvertibleBondScenario = {
  id: "MA-39",
  title: "可转换债券筹资 / Convertible bond financing",
  source: "自编，仿教材例题风格",
  // MA-34's chapter, so the sample joins its long-term financing group after MA-34 (D1327).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["长期筹资"] }],
  inputs: ma39Inputs,
  expected: ma39Expectation(
    ["100.00", "966.20", "1402.59", "1402.59", "1402.59", "13.14", "20.00"],
    { conversion: "convert", range: "within" },
  ),
  years: [
    [0, "887.00", "880.00", "887.00"],
    [1, "893.44", "932.80", "932.80"],
    [2, "900.65", "988.77", "988.77"],
    [3, "908.72", "1048.09", "1048.09"],
    [4, "917.77", "1110.98", "1110.98"],
    [5, "927.90", "1177.64", "1177.64"],
    [6, "939.25", "1248.30", "1248.30"],
    [7, "951.96", "1323.19", "1323.19"],
    [8, "966.20", "1402.59", "1402.59"],
  ],
};

/** 21 characters: one past the length rule. */
const twentyOne = "1000".padStart(21, "0");

/** Cases n1–n7 and more: the inputs and every field issue they raise, in Tab order. */
export const ma39FieldErrors: readonly ConvertibleBondIssueCase[] = [
  { inputs: withMa39({ term: "11" }), issues: ["term out_of_range"] },
  { inputs: withMa39({ callYear: "8.5" }), issues: ["callYear invalid"] },
  { inputs: withMa39({ couponRate: "10%" }), issues: ["couponRate invalid"] },
  { inputs: withMa39({ conversionRatio: "" }), issues: ["conversionRatio required"] },
  { inputs: withMa39({ taxRate: "100" }), issues: ["taxRate out_of_range"] },
  { inputs: withMa39({ issuePrice: "-0" }), issues: ["issuePrice invalid"] },
  { inputs: withMa39({ straightRate: "0" }), issues: ["straightRate out_of_range"] },
  { inputs: withMa39({ callYear: "8.0" }), issues: ["callYear invalid"] },
  { inputs: withMa39({ conversionRatio: "10001" }), issues: ["conversionRatio out_of_range"] },
  { inputs: withMa39({ faceValue: "1e3" }), issues: ["faceValue invalid"] },
  { inputs: withMa39({ growthRate: "6%" }), issues: ["growthRate invalid"] },
  { inputs: withMa39({ callPrice: "0" }), issues: ["callPrice out_of_range"] },
  { inputs: withMa39({ equityCost: "100" }), issues: ["equityCost out_of_range"] },
  { inputs: withMa39({ sharePrice: "22.001" }), issues: ["sharePrice invalid"] },
  { inputs: withMa39({ faceValue: twentyOne }), issues: ["faceValue invalid"] },
  // With a field issue the whole-set rules are not judged.
  { inputs: withMa39({ term: "5", equityCost: "" }), issues: ["equityCost required"] },
  {
    inputs: withMa39({ faceValue: "", term: "0", growthRate: "6%" }),
    issues: ["faceValue required", "term out_of_range", "growthRate invalid"],
  },
];

/** Cases r1–r5 and r3′: each breaks a whole-set rule; the first broken one is reported. */
export const ma39RuleBreaks: readonly ConvertibleBondIssueCase[] = [
  { inputs: withMa39({ term: "5" }), issues: ["call_after_term"] },
  { inputs: withMa39({ equityCost: "9" }), issues: ["range_empty"] },
  { inputs: withMa39({ issuePrice: "2500" }), issues: ["irr_not_positive"] },
  { inputs: withMa39({ issuePrice: "2202.59" }), issues: ["irr_not_positive"] },
  { inputs: withMa39({ issuePrice: "0.01" }), issues: ["irr_out_of_range"] },
  { inputs: withMa39({ term: "5", equityCost: "9" }), issues: ["call_after_term"] },
];

// MA-40 (FAMA-87, D1332): investment project sensitivity by the max-min method. A 600,000
// project lasts 5 years (straight-line, no salvage), sells 10,000 units a year at 100 with a unit
// variable cost of 60 and 200,000 of fixed cash cost; tax 25%, discount rate 10%. Its NPV is
// 82,341.62; price is the most sensitive (break-even 97.10, coefficient 34.53), unit variable cost
// is next (-20.72) because it exceeds the margin 40, and a 10% adverse change in price, volume or
// unit variable cost alone leaves NPV not positive. The PO's own data in the style of textbook
// examples; every expected value is a constant checked by the exact-fraction script
// design/tasks/FAMA-87-evidence/recompute-fama87.py, never computed by the system under test.
import type {
  ProjectSensitivityContrast,
  ProjectSensitivityExpectation,
  ProjectSensitivityIssueCase,
  ProjectSensitivitySampleClaims,
  ProjectSensitivitySampleInputs,
  ProjectSensitivitySampleVariable,
  ProjectSensitivityScenario,
} from "./project-sensitivity-types.ts";

export const ma40Inputs = {
  investment: "600000",
  life: "5",
  volume: "10000",
  price: "100",
  unitVariableCost: "60",
  fixedCost: "200000",
  taxRate: "25",
  discountRate: "10",
} as const satisfies ProjectSensitivitySampleInputs;

export type Ma40Change = Partial<ProjectSensitivitySampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa40(change: Ma40Change): ProjectSensitivitySampleInputs {
  return { ...ma40Inputs, ...change };
}

/** m, D, OCF, A, PV and NPV, the NPV table's order. */
export type Ma40Summary = readonly [string, string, string, string, string, string];
/** The coefficients of price, volume, unit variable cost, fixed cash cost and investment. */
export type Ma40Coefficients = readonly [string, string, string, string, string];

/** The claims from the runner-up and the variables a 10% adverse change makes fragile. */
export const ma40Claims = (
  runnerUp: ProjectSensitivitySampleClaims["runnerUp"],
  fragile: readonly ProjectSensitivitySampleVariable[] = [],
): ProjectSensitivitySampleClaims => ({
  runnerUp,
  adverseTen: { kind: fragile.length > 0 ? "fragile" : "robust", variables: fragile },
});

/** A result from its NPV table, its coefficients and its claims. */
export function ma40Expectation(
  [
    contributionMargin,
    depreciation,
    operatingCashFlow,
    annuityFactor,
    presentValue,
    npv,
  ]: Ma40Summary,
  [price, volume, unitVariableCost, fixedCost, investment]: Ma40Coefficients,
  claims: ProjectSensitivitySampleClaims,
): ProjectSensitivityExpectation {
  return {
    contributionMargin,
    depreciation,
    operatingCashFlow,
    annuityFactor,
    presentValue,
    netPresentValue: npv,
    coefficients: { price, volume, unitVariableCost, fixedCost, investment },
    claims,
  };
}

/** One contrast: the change, its NPV table, its coefficients and its claims. */
export const ma40Contrast = (
  change: Ma40Change,
  summary: Ma40Summary,
  coefficients: Ma40Coefficients,
  claims: ProjectSensitivitySampleClaims,
): ProjectSensitivityContrast => ({
  inputs: withMa40(change),
  expected: ma40Expectation(summary, coefficients, claims),
});

const row = (breakEven: string, change: string, npvAtTenPercent: string, coefficient: string) => ({
  breakEven,
  change,
  npvAtTenPercent,
  coefficient,
});

export const ma40ProjectSensitivity: ProjectSensitivityScenario = {
  id: "MA-40",
  title: "投资项目敏感分析 / Project sensitivity analysis",
  source: "自编，仿教材例题风格",
  // MA-6's chapter, so the sample joins its capital budgeting group after MA-6 (D1332).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["投资项目资本预算"] }],
  inputs: ma40Inputs,
  expected: ma40Expectation(
    ["40.00", "120000.00", "180000.00", "3.7908", "682341.62", "82341.62"],
    ["34.53", "13.81", "-20.72", "-6.91", "-5.91"],
    ma40Claims("unitVariableCost", ["price", "volume", "unitVariableCost"]),
  ),
  variables: {
    price: row("97.10", "-2.90", "366650.63", "34.53"),
    volume: row("9275.95", "-7.24", "196065.22", "13.81"),
    unitVariableCost: row("62.90", "4.83", "-88243.79", "-20.72"),
    fixedCost: row("228962.02", "14.48", "25479.82", "-6.91"),
    investment: row("701598.54", "16.93", "33713.98", "-5.91"),
  },
};

/** Cases n1–n8 and more: the inputs and every field issue they raise, in Tab order. */
export const ma40FieldErrors: readonly ProjectSensitivityIssueCase[] = [
  { inputs: withMa40({ life: "11" }), issues: ["life out_of_range"] },
  { inputs: withMa40({ volume: "100.5" }), issues: ["volume invalid"] },
  { inputs: withMa40({ taxRate: "25%" }), issues: ["taxRate invalid"] },
  { inputs: withMa40({ price: "" }), issues: ["price required"] },
  { inputs: withMa40({ discountRate: "0" }), issues: ["discountRate out_of_range"] },
  { inputs: withMa40({ investment: "-0" }), issues: ["investment invalid"] },
  { inputs: withMa40({ taxRate: "100" }), issues: ["taxRate out_of_range"] },
  { inputs: withMa40({ fixedCost: "0" }), issues: ["fixedCost out_of_range"] },
  { inputs: withMa40({ life: "5.0" }), issues: ["life invalid"] },
  { inputs: withMa40({ investment: "1e3" }), issues: ["investment invalid"] },
  { inputs: withMa40({ volume: "100000" }), issues: ["volume out_of_range"] },
  { inputs: withMa40({ price: "100.001" }), issues: ["price invalid"] },
  { inputs: withMa40({ fixedCost: "1".padStart(21, "0") }), issues: ["fixedCost invalid"] },
  // With a field issue the whole-set rules are not judged.
  { inputs: withMa40({ price: "60", taxRate: "" }), issues: ["taxRate required"] },
  {
    inputs: withMa40({ investment: "", life: "0", taxRate: "25%" }),
    issues: ["investment required", "life out_of_range", "taxRate invalid"],
  },
];

/** Case h: one year, no tax; the price coefficient is exactly 10,000. */
export function hInputs(change: Ma40Change = {}): Ma40Change {
  const h = { investment: "800", life: "1", volume: "1000", price: "1000" } as const;
  return { ...h, unitVariableCost: "999", fixedCost: "20", taxRate: "0", ...change };
}

/** Case k: one year, no tax; the fixed cash cost's coefficient is exactly -0.1. */
export function kInputs(change: Ma40Change = {}): Ma40Change {
  const k = { investment: "8000", life: "1", volume: "110", price: "100" } as const;
  return { ...k, unitVariableCost: "10", fixedCost: "100", taxRate: "0", ...change };
}

/** Cases h′, k′, z, z′, y and x: each breaks a whole-set rule; the first broken one is reported. */
export const ma40RuleBreaks: readonly ProjectSensitivityIssueCase[] = [
  { inputs: withMa40(hInputs({ investment: "800.01" })), issues: ["sensitivity_out_of_range"] },
  { inputs: withMa40(kInputs({ fixedCost: "99.99" })), issues: ["sensitivity_out_of_range"] },
  { inputs: withMa40(kInputs({ fixedCost: "1100" })), issues: ["npv_not_positive"] },
  {
    inputs: withMa40(kInputs({ investment: "7999.99", fixedCost: "1100" })),
    issues: ["sensitivity_out_of_range"],
  },
  { inputs: withMa40({ price: "60" }), issues: ["npv_not_positive"] },
  { inputs: withMa40({ discountRate: "20" }), issues: ["npv_not_positive"] },
];

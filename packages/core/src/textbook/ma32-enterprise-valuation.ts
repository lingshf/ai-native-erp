// MA-32 (FAMA-73, D1299): entity valuation by discounted free cash flow, three forecast years and
// a perpetual-growth terminal value. 甲公司 values 乙公司: free cash flow of 600, 700 and 800 in
// years 1 to 3, growing 5% a year after that; a 10% weighted average cost of capital; net debt
// of 3,000. The forecast years are worth 1,725.01 today and the terminal value 16,800.00
// (12,622.09 today), so the entity is worth 14,347.10 and the equity 11,347.10. The PO's own data
// in the style of textbook examples; every expected value is a hand-calculated constant checked
// by an integer-cent script (design/tasks/FAMA-73-evidence), never computed by the system under
// test.
import type {
  EnterpriseValuationContrast,
  EnterpriseValuationExpectation,
  EnterpriseValuationIssueCase,
  EnterpriseValuationSampleClaims,
  EnterpriseValuationSampleInputs,
  EnterpriseValuationScenario,
} from "./enterprise-valuation-types.ts";

export const ma32Inputs = {
  fcf1: "600.00",
  fcf2: "700.00",
  fcf3: "800.00",
  wacc: "10.00",
  growthRate: "5.00",
  netDebt: "3000.00",
} as const satisfies EnterpriseValuationSampleInputs;

export type Ma32Change = Partial<EnterpriseValuationSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa32(change: Ma32Change): EnterpriseValuationSampleInputs {
  return { ...ma32Inputs, ...change };
}

/** PV1, PV2, PV3, PVF, TV, PVTV, E and Q, in the result's order. */
export type Ma32Figures = readonly [string, string, string, string, string, string, string, string];
/** The terminal and equity claims, in that order. */
export type Ma32Claims = readonly [
  EnterpriseValuationSampleClaims["terminal"],
  EnterpriseValuationSampleClaims["equity"],
];

/** A result from its eight figures and its two claims. */
export function ma32Expectation(
  [pv1, pv2, pv3, pvf, tv, pvtv, entity, equity]: Ma32Figures,
  [terminal, equityClaim]: Ma32Claims,
): EnterpriseValuationExpectation {
  return {
    status: "calculated",
    presentValue1: pv1,
    presentValue2: pv2,
    presentValue3: pv3,
    forecastPresentValue: pvf,
    terminalValue: tv,
    terminalPresentValue: pvtv,
    entityValue: entity,
    equityValue: equity,
    claims: { terminal, equity: equityClaim },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma32Contrast = (
  change: Ma32Change,
  figures: Ma32Figures,
  claims: Ma32Claims,
): EnterpriseValuationContrast => ({
  inputs: withMa32(change),
  expected: ma32Expectation(figures, claims),
});

/** The sample's figures before net debt: the contrasts that change only ND reuse them. */
export const ma32EntityFigures = [
  "545.45",
  "578.51",
  "601.05",
  "1725.01",
  "16800.00",
  "12622.09",
  "14347.10",
] as const;

export const ma32EnterpriseValuation: EnterpriseValuationScenario = {
  id: "MA-32",
  title: "企业价值评估 / Enterprise valuation",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["企业价值评估"] }],
  inputs: ma32Inputs,
  expected: ma32Expectation([...ma32EntityFigures, "11347.10"], ["dominant", "positive"]),
};

/** 21 characters: one past the length rule. */
const twentyOne = "0000000000000003000.0";

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma32FieldErrors: readonly EnterpriseValuationIssueCase[] = [
  { inputs: withMa32({ fcf1: "" }), issues: ["fcf1 required"] },
  { inputs: withMa32({ netDebt: "" }), issues: ["netDebt required"] },
  { inputs: withMa32({ fcf1: "-1000000" }), issues: ["fcf1 out_of_range"] },
  { inputs: withMa32({ fcf3: "0" }), issues: ["fcf3 out_of_range"] },
  { inputs: withMa32({ fcf3: "-1" }), issues: ["fcf3 out_of_range"] },
  { inputs: withMa32({ fcf3: "1000000" }), issues: ["fcf3 out_of_range"] },
  { inputs: withMa32({ wacc: "0" }), issues: ["wacc out_of_range"] },
  { inputs: withMa32({ wacc: "100.01" }), issues: ["wacc out_of_range"] },
  { inputs: withMa32({ growthRate: "-0.01" }), issues: ["growthRate out_of_range"] },
  { inputs: withMa32({ growthRate: "50.01" }), issues: ["growthRate out_of_range"] },
  { inputs: withMa32({ netDebt: "1000000000" }), issues: ["netDebt out_of_range"] },
  { inputs: withMa32({ fcf1: "600.001" }), issues: ["fcf1 invalid"] },
  { inputs: withMa32({ wacc: "10%" }), issues: ["wacc invalid"] },
  { inputs: withMa32({ fcf1: "--1" }), issues: ["fcf1 invalid"] },
  { inputs: withMa32({ netDebt: twentyOne }), issues: ["netDebt invalid"] },
  // n4′: with a field issue the whole-set rule is not judged.
  { inputs: withMa32({ growthRate: "12", netDebt: "" }), issues: ["netDebt required"] },
];

/** Case n4: a cost of capital not above the growth rate breaks the whole-set rule. */
export const ma32RuleBreaks: readonly EnterpriseValuationIssueCase[] = [
  { inputs: withMa32({ growthRate: "10" }), issues: ["growth_not_below_wacc"] },
  { inputs: withMa32({ growthRate: "12" }), issues: ["growth_not_below_wacc"] },
];

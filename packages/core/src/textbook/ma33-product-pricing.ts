// MA-33 (FAMA-76, D1310): product pricing by full-cost-plus, variable-cost-plus and target
// costing. 甲公司 makes 10,000 units of product A at 60 of direct materials, 30 of direct labour
// and 10 of variable overhead a unit, with 400,000 of fixed overhead a year; it marks up 30% on
// full cost and 70% on variable cost, and the market's target price is 175 with a target margin of
// 25% of price. The unit variable cost is 100.00 and the unit manufacturing cost 140.00, so the
// full-cost-plus price is 182.00 and the variable-cost-plus price 170.00; the target cost is
// 131.25, 8.75 below the unit cost. The PO's own data in the style of textbook examples; every
// expected value is a hand-calculated constant checked by an integer-cent script
// (design/tasks/FAMA-76-evidence), never computed by the system under test.
import type {
  ProductPricingContrast,
  ProductPricingExpectation,
  ProductPricingIssueCase,
  ProductPricingSampleClaims,
  ProductPricingSampleInputs,
  ProductPricingScenario,
} from "./product-pricing-types.ts";

export const ma33Inputs = {
  directMaterials: "60.00",
  directLabour: "30.00",
  variableOverhead: "10.00",
  fixedOverhead: "400000.00",
  quantity: "10000",
  fullCostMarkup: "30.00",
  variableCostMarkup: "70.00",
  targetPrice: "175.00",
  targetMargin: "25.00",
} as const satisfies ProductPricingSampleInputs;

export type Ma33Change = Partial<ProductPricingSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa33(change: Ma33Change): ProductPricingSampleInputs {
  return { ...ma33Inputs, ...change };
}

/** VMC, FOHu, UMC, P1, P2, TPr, TC and gap, in the result's order. */
export type Ma33Figures = readonly [string, string, string, string, string, string, string, string];
/** The gap and full-price claims, in that order. */
export type Ma33Claims = readonly [
  ProductPricingSampleClaims["gap"],
  ProductPricingSampleClaims["fullPrice"],
];

/** A result from its eight figures and its two claims. */
export function ma33Expectation(
  [variable, fixedUnit, manufacturing, fullPrice, variablePrice, profit, target, gap]: Ma33Figures,
  [gapClaim, fullPriceClaim]: Ma33Claims,
): ProductPricingExpectation {
  return {
    status: "calculated",
    unitVariableCost: variable,
    unitFixedOverhead: fixedUnit,
    unitManufacturingCost: manufacturing,
    fullCostPlusPrice: fullPrice,
    variableCostPlusPrice: variablePrice,
    unitTargetProfit: profit,
    targetCost: target,
    costGap: gap,
    claims: { gap: gapClaim, fullPrice: fullPriceClaim },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma33Contrast = (
  change: Ma33Change,
  figures: Ma33Figures,
  claims: Ma33Claims,
): ProductPricingContrast => ({
  inputs: withMa33(change),
  expected: ma33Expectation(figures, claims),
});

export const ma33ProductPricing: ProductPricingScenario = {
  id: "MA-33",
  title: "产品定价 / Product pricing",
  source: "自编，仿教材例题风格",
  // As MA-12's, so the sample joins the short-term decisions group (D1310 ①).
  references: [
    { book: "openstax-ma", chapters: ["10 Short-Term Decision Making"] },
    { book: "renda-guanli", chapters: ["短期经营决策"] },
    { book: "cpa-caiwu-chengben", chapters: ["短期经营决策"] },
  ],
  inputs: ma33Inputs,
  expected: ma33Expectation(
    ["100.00", "40.00", "140.00", "182.00", "170.00", "43.75", "131.25", "8.75"],
    ["aboveTarget", "aboveMarket"],
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "175.00".padStart(21, "0");

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma33FieldErrors: readonly ProductPricingIssueCase[] = [
  { inputs: withMa33({ directMaterials: "" }), issues: ["directMaterials required"] },
  { inputs: withMa33({ targetMargin: "" }), issues: ["targetMargin required"] },
  { inputs: withMa33({ directMaterials: "0" }), issues: ["directMaterials out_of_range"] },
  { inputs: withMa33({ directLabour: "1000000" }), issues: ["directLabour out_of_range"] },
  { inputs: withMa33({ fixedOverhead: "1000000000" }), issues: ["fixedOverhead out_of_range"] },
  { inputs: withMa33({ quantity: "0" }), issues: ["quantity out_of_range"] },
  { inputs: withMa33({ quantity: "10000000" }), issues: ["quantity out_of_range"] },
  { inputs: withMa33({ fullCostMarkup: "500.01" }), issues: ["fullCostMarkup out_of_range"] },
  {
    inputs: withMa33({ variableCostMarkup: "1000.01" }),
    issues: ["variableCostMarkup out_of_range"],
  },
  { inputs: withMa33({ targetPrice: "0" }), issues: ["targetPrice out_of_range"] },
  { inputs: withMa33({ targetMargin: "100" }), issues: ["targetMargin out_of_range"] },
  { inputs: withMa33({ directMaterials: "60.001" }), issues: ["directMaterials invalid"] },
  { inputs: withMa33({ fullCostMarkup: "30%" }), issues: ["fullCostMarkup invalid"] },
  { inputs: withMa33({ quantity: "10000.0" }), issues: ["quantity invalid"] },
  { inputs: withMa33({ directLabour: "-0" }), issues: ["directLabour invalid"] },
  { inputs: withMa33({ targetPrice: twentyOne }), issues: ["targetPrice invalid"] },
  {
    inputs: withMa33({ directMaterials: "", quantity: "10000.0", targetPrice: "0" }),
    issues: ["directMaterials required", "quantity invalid", "targetPrice out_of_range"],
  },
];

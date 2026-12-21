// MA-33 (FAMA-76, D1310): the task book's contrasts a–e, t1–t3, w1–w3 and n4 (n1–n3 are in
// ma33-product-pricing.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-76-evidence/recompute-fama76.py (D841, rule 34); n4 follows from the formulas
// directly. Each row is [VMC, FOHu, UMC, P1, P2, TPr, TC, gap], then the claims; together they
// witness all four claim cells. t1, t2 and t3 each round one half cent away from zero.
import { ma33Contrast } from "./ma33-product-pricing.ts";
import type { ProductPricingContrast } from "./product-pricing-types.ts";

const COST_MAX = "999999.99";
const PRICE_MAX = "9999999.99";
/** Direct materials of one cent and no other cost, as t2 and w2 have. */
const centOnly = {
  directMaterials: "0.01",
  directLabour: "0",
  variableOverhead: "0",
  fixedOverhead: "0",
} as const;

export const ma33Contrasts = {
  // a. A lower full-cost markup: the full-cost-plus price falls below the target price.
  lowerFullMarkup: ma33Contrast(
    { fullCostMarkup: "20" },
    ["100.00", "40.00", "140.00", "168.00", "170.00", "43.75", "131.25", "8.75"],
    ["aboveTarget", "notAboveMarket"],
  ),
  // b. A 20% target margin: the cost gap is exactly zero, which is not above the target cost.
  gapZero: ma33Contrast(
    { targetMargin: "20" },
    ["100.00", "40.00", "140.00", "182.00", "170.00", "35.00", "140.00", "0.00"],
    ["withinTarget", "aboveMarket"],
  ),
  // c. As b with a 25% full-cost markup: the full-cost-plus price equals the target price.
  priceAtTarget: ma33Contrast(
    { targetMargin: "20", fullCostMarkup: "25" },
    ["100.00", "40.00", "140.00", "175.00", "170.00", "35.00", "140.00", "0.00"],
    ["withinTarget", "notAboveMarket"],
  ),
  // d. Fewer units: the unit fixed overhead, unit cost and full-cost-plus price all rise.
  lowerVolume: ma33Contrast(
    { quantity: "8000" },
    ["100.00", "50.00", "150.00", "195.00", "170.00", "43.75", "131.25", "18.75"],
    ["aboveTarget", "aboveMarket"],
  ),
  // e. No fixed overhead: a negative cost gap.
  noFixedOverhead: ma33Contrast(
    { fixedOverhead: "0" },
    ["100.00", "0.00", "100.00", "130.00", "170.00", "43.75", "131.25", "-31.25"],
    ["withinTarget", "notAboveMarket"],
  ),
  // t1. The unit fixed overhead 0.005 rounds up to 0.01.
  t1: ma33Contrast(
    { fixedOverhead: "0.01", quantity: "2" },
    ["100.00", "0.01", "100.01", "130.01", "170.00", "43.75", "131.25", "-31.24"],
    ["withinTarget", "notAboveMarket"],
  ),
  // t2. Both markups on 0.10 give 0.105, which rounds up to 0.11.
  t2: ma33Contrast(
    { ...centOnly, directMaterials: "0.10", fullCostMarkup: "5", variableCostMarkup: "5" },
    ["0.10", "0.00", "0.10", "0.11", "0.11", "43.75", "131.25", "-131.15"],
    ["withinTarget", "notAboveMarket"],
  ),
  // t3. The unit target profit 0.005 rounds up to 0.01.
  t3: ma33Contrast(
    { targetPrice: "0.10", targetMargin: "5" },
    ["100.00", "40.00", "140.00", "182.00", "170.00", "0.01", "0.09", "139.91"],
    ["aboveTarget", "aboveMarket"],
  ),
  // w1. Every cost and markup at its upper bound: the widest full-cost-plus price.
  w1: ma33Contrast(
    {
      directMaterials: COST_MAX,
      directLabour: COST_MAX,
      variableOverhead: COST_MAX,
      fixedOverhead: "999999999.99",
      quantity: "1",
      fullCostMarkup: "500",
      variableCostMarkup: "1000",
      targetPrice: PRICE_MAX,
      targetMargin: "0",
    },
    [
      "2999999.97",
      "999999999.99",
      "1002999999.96",
      "6017999999.76",
      "32999999.67",
      "0.00",
      "9999999.99",
      "992999999.97",
    ],
    ["aboveTarget", "aboveMarket"],
  ),
  // w2. The least cost against the highest target price: the most negative cost gap.
  w2: ma33Contrast(
    {
      ...centOnly,
      fullCostMarkup: "0",
      variableCostMarkup: "0",
      targetPrice: PRICE_MAX,
      targetMargin: "0",
    },
    ["0.01", "0.00", "0.01", "0.01", "0.01", "0.00", "9999999.99", "-9999999.98"],
    ["withinTarget", "notAboveMarket"],
  ),
  // w3. The highest target margin still leaves a target cost above zero.
  w3: ma33Contrast(
    { targetMargin: "99.99" },
    ["100.00", "40.00", "140.00", "182.00", "170.00", "174.98", "0.02", "139.98"],
    ["aboveTarget", "aboveMarket"],
  ),
  // n4. No markups, margin or fixed overhead: every price is the unit variable cost.
  zeroMarkups: ma33Contrast(
    { targetMargin: "0", fullCostMarkup: "0", variableCostMarkup: "0", fixedOverhead: "0" },
    ["100.00", "0.00", "100.00", "100.00", "100.00", "0.00", "175.00", "-75.00"],
    ["withinTarget", "notAboveMarket"],
  ),
} as const satisfies Record<string, ProductPricingContrast>;

// MA-43 (FAMA-93, D1348): the task book's contrasts a, b, c, t, k0, u0, u0k0, m, r, z, o, x2′ and
// w (the rule breaks x1, x1′, x2, x2″ and x1+x2 and the field errors n1–n10 are in
// ma43-safety-stock.ts), every figure from the exact-fraction script
// design/tasks/FAMA-93-evidence/recompute-fama93.py (D841, rule 34). Each contrast is the mean,
// then every option's row [safety stock, reorder point, expected shortage, stockout cost,
// carrying cost, total cost], the lowest row's index and the claims. The sample, a, b and c
// witness the four claim pairs; t and u0k0 tie and take the smaller safety stock; z expects a
// shortage that shows 0.00; r's two costs show 0.01 more than the total.
import {
  ma43Claims as claims,
  ma43Contrast as contrast,
  ma43Distribution as distribution,
  ma43Tied as tied,
} from "./ma43-safety-stock.ts";
import type { SafetyStockContrast } from "./safety-stock-types.ts";

const STEPS = ["80", "90", "100", "110", "120"];
const SKEWED = distribution(STEPS, ["5", "15", "45", "30", "5"]);
const max = "999999.99";

/** Stockout, carrying and total cost: one option's three annual costs. */
type Costs = readonly [string, string, string];

/** The sample's three options (B 0, 10 and 20) with each one's costs. */
const sampleRows = (...costs: readonly [Costs, Costs, Costs]) =>
  [
    ["0.00", "100.00", "3.00"],
    ["10.00", "110.00", "0.50"],
    ["20.00", "120.00", "0.00"],
  ].map(([B = "", R = "", S = ""], row) => [B, R, S, ...costs[row]] as const);

export const ma43Contrasts = {
  // a. All demand at 100: one option, nothing short, nothing held.
  certain: contrast(
    distribution(STEPS, ["0", "0", "100", "0", "0"]),
    "100.00",
    [["0.00", "100.00", "0.00", "0.00", "0.00", "0.00"]],
    0,
    claims("none", "none"),
  ),
  // b. Ku 40: holding 20 is cheapest and nothing is short.
  costlyStockout: contrast(
    { stockoutCostPerUnit: "40" },
    "100.00",
    sampleRows(
      ["1440.00", "0.00", "1440.00"],
      ["240.00", "30.00", "270.00"],
      ["0.00", "60.00", "60.00"],
    ),
    2,
    claims("positive", "none"),
  ),
  // c. Ku 0.5: no safety stock and shortages remain.
  cheapStockout: contrast(
    { stockoutCostPerUnit: "0.5" },
    "100.00",
    sampleRows(["18.00", "0.00", "18.00"], ["3.00", "30.00", "33.00"], ["0.00", "60.00", "60.00"]),
    0,
    claims("none", "remaining"),
  ),
  // t. Ku 1: B 0 and 10 both total 36.00; the smaller is taken.
  tie: tied(
    contrast(
      { stockoutCostPerUnit: "1" },
      "100.00",
      sampleRows(
        ["36.00", "0.00", "36.00"],
        ["6.00", "30.00", "36.00"],
        ["0.00", "60.00", "60.00"],
      ),
      0,
      claims("none", "remaining"),
    ),
  ),
  // k0. Kc 0: the largest safety stock costs nothing to hold.
  freeCarrying: contrast(
    { carryingCostPerUnit: "0" },
    "100.00",
    sampleRows(["144.00", "0.00", "144.00"], ["24.00", "0.00", "24.00"], ["0.00", "0.00", "0.00"]),
    2,
    claims("positive", "none"),
  ),
  // u0. Ku 0: a stockout costs nothing, so no safety stock.
  freeStockout: contrast(
    { stockoutCostPerUnit: "0" },
    "100.00",
    sampleRows(["0.00", "0.00", "0.00"], ["0.00", "30.00", "30.00"], ["0.00", "60.00", "60.00"]),
    0,
    claims("none", "remaining"),
  ),
  // u0k0. Ku and Kc 0: every option totals 0; the smallest is taken.
  freeBoth: tied(
    contrast(
      { stockoutCostPerUnit: "0", carryingCostPerUnit: "0" },
      "100.00",
      sampleRows(["0.00", "0.00", "0.00"], ["0.00", "0.00", "0.00"], ["0.00", "0.00", "0.00"]),
      0,
      claims("none", "remaining"),
    ),
  ),
  // m. Probabilities 5 / 15 / 45 / 30 / 5: the mean 101.50 is not whole.
  fractionalMean: contrast(
    SKEWED,
    "101.50",
    [
      ["0.00", "101.50", "3.48", "166.80", "0.00", "166.80"],
      ["8.50", "110.00", "0.50", "24.00", "25.50", "49.50"],
      ["18.50", "120.00", "0.00", "0.00", "55.50", "55.50"],
    ],
    1,
    claims("positive", "remaining"),
  ),
  // r. m with N 12.5, Ku 4.02, Kc 3.33: 25.13 + 28.31 shows 0.01 more than the total 53.43.
  roundedTotal: contrast(
    { ...SKEWED, ordersPerYear: "12.5", stockoutCostPerUnit: "4.02", carryingCostPerUnit: "3.33" },
    "101.50",
    [
      ["0.00", "101.50", "3.48", "174.62", "0.00", "174.62"],
      ["8.50", "110.00", "0.50", "25.13", "28.31", "53.43"],
      ["18.50", "120.00", "0.00", "0.00", "61.61", "61.61"],
    ],
    1,
    claims("positive", "remaining"),
  ),
  // z. Demand 100–104 at 99.99 / 0.01%: a shortage of 0.0001 shows 0.00 yet remains.
  hiddenShortage: contrast(
    distribution(["100", "101", "102", "103", "104"], ["99.99", "0.01", "0", "0", "0"]),
    "100.00",
    [
      ["0.00", "100.00", "0.00", "0.00", "0.00", "0.00"],
      ["1.00", "101.00", "0.00", "0.00", "3.00", "3.00"],
    ],
    0,
    claims("none", "remaining"),
  ),
  // o. The lower bounds: demand 0 for certain, N 0.01, both costs 0.
  lowerBounds: contrast(
    {
      ...distribution(["0", "1", "2", "3", "4"], ["100", "0", "0", "0", "0"]),
      ...{ ordersPerYear: "0.01", stockoutCostPerUnit: "0", carryingCostPerUnit: "0" },
    },
    "0.00",
    [["0.00", "0.00", "0.00", "0.00", "0.00", "0.00"]],
    0,
    claims("none", "none"),
  ),
  // x2′. The rows with probability 0 still rise, so the set is allowed.
  zeroRowsRising: contrast(
    distribution(STEPS, ["5", "20", "75", "0", "0"]),
    "97.00",
    [
      ["0.00", "97.00", "2.25", "108.00", "0.00", "108.00"],
      ["3.00", "100.00", "0.00", "0.00", "9.00", "9.00"],
    ],
    1,
    claims("positive", "none"),
  ),
  // w. Demand 0 or 9,999,999 at 50% each, N, Ku and Kc at the upper bound: the widest figures.
  widest: contrast(
    {
      ...distribution(["0", "1", "2", "3", "9999999"], ["50", "0", "0", "0", "50"]),
      ...{ ordersPerYear: "9999.99", stockoutCostPerUnit: max, carryingCostPerUnit: max },
    },
    "4999999.50",
    [
      ["0.00", "4999999.50", "2499999.75", "24999972250002775.00", "0.00", "24999972250002775.00"],
      ["4999999.50", "9999999.00", "0.00", "0.00", "4999999450000.01", "4999999450000.01"],
    ],
    1,
    claims("positive", "none"),
  ),
} as const satisfies Record<string, SafetyStockContrast>;

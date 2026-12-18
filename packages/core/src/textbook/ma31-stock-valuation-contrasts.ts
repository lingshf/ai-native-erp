// MA-31 (FAMA-72, D1290): the task book's contrasts a–f, t1, t2, w1 and w2 (n1–n4 are in
// ma31-stock-valuation.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-72-evidence/recompute-fama72.py (D841, rule 34). Each row is [D1, V, D], then
// the claims; together they witness all six claim branches.
import { ma31Contrast } from "./ma31-stock-valuation.ts";
import type { StockValuationContrast } from "./stock-valuation-types.ts";

const MAX = "999999999.99";
const C = "0.01";
const Z = "0.00";
const zeroGrowth = ["2.00", "20.00"] as const;
const edge = { growthRate: "50", requiredReturn: "50.01" } as const;

export const ma31Contrasts = {
  // a. No growth: the zero-growth model, dearer than it is worth.
  zeroGrowth: ma31Contrast({ growthRate: "0" }, [...zeroGrowth, "-20.00"], ["zero", "notWorth"]),
  // n2′. "-0" reads as 0: the same as a.
  negativeZero: ma31Contrast({ growthRate: "-0" }, [...zeroGrowth, "-20.00"], ["zero", "notWorth"]),
  // b. The price equals the value.
  equalPrice: ma31Contrast({ price: "42" }, ["2.10", "42.00", Z], ["constant", "equal"]),
  // c. No growth, priced at the value.
  zeroEqual: ma31Contrast({ growthRate: "0", price: "20" }, [...zeroGrowth, Z], ["zero", "equal"]),
  // d. No growth, cheaper than it is worth.
  zeroWorth: ma31Contrast(
    { growthRate: "0", price: "15" },
    [...zeroGrowth, "5.00"],
    ["zero", "worth"],
  ),
  // e. A higher required return lowers the value below the price.
  higherReturn: ma31Contrast(
    { requiredReturn: "12" },
    ["2.10", "30.00", "-10.00"],
    ["constant", "notWorth"],
  ),
  // f. The required return only 0.01% above the growth rate: a very large value.
  nearReturn: ma31Contrast(
    { growthRate: "9.99" },
    ["2.20", "21998.00", "21958.00"],
    ["constant", "worth"],
  ),
  // t1 (and n4″). D1 is exactly half a cent and rounds up; V uses the exact D1 (not 200.00).
  halfDividend: ma31Contrast(
    { dividend: C, ...edge, price: C },
    ["0.02", "150.00", "149.99"],
    ["constant", "worth"],
  ),
  // t2. V is exactly 2.5 cents and rounds up.
  halfValue: ma31Contrast(
    { dividend: C, growthRate: "0", requiredReturn: "40", price: "0.03" },
    [C, "0.03", Z],
    ["zero", "equal"],
  ),
  // w1. The widest value: 15,000 × D0.
  w1: ma31Contrast(
    { dividend: "999999.99", ...edge, price: C },
    ["1499999.99", "14999999850.00", "14999999849.99"],
    ["constant", "worth"],
  ),
  // w2. The lowest D.
  w2: ma31Contrast(
    { dividend: C, growthRate: "0", requiredReturn: "100", price: MAX },
    [C, C, "-999999999.98"],
    ["zero", "notWorth"],
  ),
} as const satisfies Record<string, StockValuationContrast>;

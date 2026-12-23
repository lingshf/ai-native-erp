// FA-40 (FAMA-82, D1321): the task book's contrasts a–c, d′, e′, f, g, w1 and w2 (d, e and n1–n4
// are in fa40-fair-value-measurement.ts), every figure by hand and checked by the integer-cent
// script design/tasks/FAMA-82-evidence/recompute-fama82.py (D841, rule 34). Each row is
// [NA, NB, FA, FB, FV], then the market used and the claim; b, a, c and the sample witness the
// four values, d′ and e′ the whole-set rules' edges and f equal prices less transport.
import { fa40Contrast } from "./fa40-fair-value-measurement.ts";
import type { FairValueMeasurementContrast } from "./fair-value-measurement-types.ts";

const widest = "999999999.99";
const allZero = {
  transactionCostA: "0",
  transportCostA: "0",
  transactionCostB: "0",
  transportCostB: "0",
} as const;

export const fa40Contrasts = {
  // a. Market A is principal although market B nets more.
  principalA: fa40Contrast(
    { principalMarket: "A" },
    ["21.00", "22.00", "24.00", "23.00", "24.00"],
    "A",
    "principalOverAdvantageous",
  ),
  // b. Market B is principal and also nets more.
  principalB: fa40Contrast(
    { principalMarket: "B" },
    ["21.00", "22.00", "24.00", "23.00", "23.00"],
    "B",
    "principal",
  ),
  // c. Lower transaction costs in A: A nets more and also has the higher price less transport.
  cheaperA: fa40Contrast(
    { transactionCostA: "1" },
    ["23.00", "22.00", "24.00", "23.00", "24.00"],
    "A",
    "mostAdvantageous",
  ),
  // d′. Equal nets with a principal market: no whole-set rule, and equal counts as principal.
  tiedPrincipalA: fa40Contrast(
    { transactionCostA: "2", principalMarket: "A" },
    ["22.00", "22.00", "24.00", "23.00", "24.00"],
    "A",
    "principal",
  ),
  // e′. Market A nets one cent: just inside the whole-set rule.
  oneCent: fa40Contrast(
    { transportCostA: "22.99" },
    ["0.01", "22.00", "3.01", "23.00", "23.00"],
    "B",
    "mostAdvantageous",
  ),
  // f. Equal prices less transport: equal counts as mostAdvantageous.
  equalPrices: fa40Contrast(
    { priceA: "25", transactionCostA: "2" },
    ["21.00", "22.00", "23.00", "23.00", "23.00"],
    "B",
    "mostAdvantageous",
  ),
  // g. Market B is principal although market A nets more.
  principalBLower: fa40Contrast(
    { transactionCostA: "1", principalMarket: "B" },
    ["23.00", "22.00", "24.00", "23.00", "23.00"],
    "B",
    "principalOverAdvantageous",
  ),
  // w1. The widest values, equal prices, one cent of transaction costs in B.
  w1: fa40Contrast(
    { ...allZero, priceA: widest, priceB: widest, transactionCostB: "0.01" },
    [widest, "999999999.98", widest, widest, widest],
    "A",
    "mostAdvantageous",
  ),
  // w2. The widest values with B principal and a cent lower.
  w2: fa40Contrast(
    { ...allZero, principalMarket: "B", priceA: widest, priceB: "999999999.98" },
    [widest, "999999999.98", widest, "999999999.98", "999999999.98"],
    "B",
    "principalOverAdvantageous",
  ),
} as const satisfies Record<string, FairValueMeasurementContrast>;

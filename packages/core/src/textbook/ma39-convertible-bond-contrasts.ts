// MA-39 (FAMA-85, D1327): the task book's contrasts a–e, h, h′, h″, t, q and k10 (r1–r5 and
// n1–n7 are in ma39-convertible-bond.ts), every figure from the exact-fraction script
// design/tasks/FAMA-85-evidence/recompute-fama85.py (D841, rule 34). Each row is [Ic, PB_k, CV_k,
// FV_k, X, pre-tax cost, pre-tax cost of equity], then the claims. The sample, e, a, b, c and d
// witness the six claim pairs; h, h′ and h″ all show 12.00% yet sit at, above and below the
// straight-bond rate; t sits at the pre-tax cost of equity; q converts at exactly the call price.
import type { ConvertibleBondContrast } from "./convertible-bond-types.ts";
import { ma39Contrast } from "./ma39-convertible-bond.ts";

const atPar = { growthRate: "0", couponRate: "12", callPrice: "1000" } as const;

export const ma39Contrasts = {
  // a. Slower growth: still converts, but the cost falls to the straight-bond rate's side.
  slowGrowth: ma39Contrast(
    { growthRate: "4" },
    ["100.00", "966.20", "1204.34", "1204.34", "1204.34", "11.68", "20.00"],
    { conversion: "convert", range: "tooLow" },
  ),
  // b. Slower still: the conversion value is below the call price.
  redeemed: ma39Contrast(
    { growthRate: "2" },
    ["100.00", "966.20", "1031.06", "1031.06", "1050.00", "10.43", "20.00"],
    { conversion: "redeem", range: "tooLow" },
  ),
  // c. Twice the conversion ratio: too dear for the issuer.
  doubleRatio: ma39Contrast(
    { conversionRatio: "80" },
    ["100.00", "966.20", "2805.17", "2805.17", "2805.17", "20.67", "20.00"],
    { conversion: "convert", range: "tooHigh" },
  ),
  // d. No growth and a 22% coupon: redeemed, yet too dear.
  highCoupon: ma39Contrast(
    { growthRate: "0", couponRate: "22" },
    ["220.00", "1169.01", "880.00", "1169.01", "1050.00", "22.28", "20.00"],
    { conversion: "redeem", range: "tooHigh" },
  ),
  // e. No growth and a 13% coupon: redeemed and within the range.
  redeemedWithin: ma39Contrast(
    { growthRate: "0", couponRate: "13" },
    ["130.00", "1016.90", "880.00", "1016.90", "1050.00", "13.39", "20.00"],
    { conversion: "redeem", range: "within" },
  ),
  // h. The cost is exactly the straight-bond rate: NPV(12%) = 0, so tooLow.
  atStraightRate: ma39Contrast(
    atPar,
    ["120.00", "1000.00", "880.00", "1000.00", "1000.00", "12.00", "20.00"],
    { conversion: "redeem", range: "tooLow" },
  ),
  // h′. One cent below par: shows 12.00%, yet NPV(12%) > 0, so within.
  justAbove: ma39Contrast(
    { ...atPar, issuePrice: "999.99" },
    ["120.00", "1000.00", "880.00", "1000.00", "1000.00", "12.00", "20.00"],
    { conversion: "redeem", range: "within" },
  ),
  // h″. One cent above par: shows 12.00% and NPV(12%) < 0, so tooLow.
  justBelow: ma39Contrast(
    { ...atPar, issuePrice: "1000.01" },
    ["120.00", "1000.00", "880.00", "1000.00", "1000.00", "12.00", "20.00"],
    { conversion: "redeem", range: "tooLow" },
  ),
  // t. The cost is exactly the pre-tax cost of equity: NPV(20%) = 0, so tooHigh.
  atEquityCost: ma39Contrast(
    { ...atPar, couponRate: "20" },
    ["200.00", "1135.20", "880.00", "1135.20", "1000.00", "20.00", "20.00"],
    { conversion: "redeem", range: "tooHigh" },
  ),
  // q. The conversion value is exactly the call price: not above it, so redeem.
  atCallPrice: ma39Contrast(
    { growthRate: "0", sharePrice: "26.25" },
    ["100.00", "966.20", "1050.00", "1050.00", "1050.00", "10.43", "20.00"],
    { conversion: "redeem", range: "tooLow" },
  ),
  // k10. Called at maturity: the longest table, eleven rows.
  atMaturity: ma39Contrast(
    { callYear: "10" },
    ["100.00", "1000.00", "1575.95", "1575.95", "1575.95", "13.11", "20.00"],
    { conversion: "convert", range: "within" },
  ),
} as const satisfies Record<string, ConvertibleBondContrast>;

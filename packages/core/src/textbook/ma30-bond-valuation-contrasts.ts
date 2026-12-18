// MA-30 (FAMA-71, D1285): the task book's contrasts a–h, t1–t3, w1, w2 and p1 (n1–n3 are in
// ma30-bond-valuation.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-71-evidence/recompute-fama71.py (D841, rule 34), plus the fixed witnesses of
// the two branches only the random section met. Each row is [I, PVI, PVM, V, D], then the claims.
import type { BondValuationContrast } from "./bond-valuation-types.ts";
import { ma30Contrast } from "./ma30-bond-valuation.ts";

const MAX = "999999999.99";
const C = "0.01";
const Z = "0.00";
const sampleRows = ["80.00", "303.26", "620.92", "924.18"] as const;
const parRows = ["80.00", "319.42", "680.58", "1000.00"] as const;
const tiny = { faceValue: "0.01", years: "1", price: "0.01" } as const;

export const ma30Contrasts = {
  // a. Equal rates: the value is exactly face value.
  par: ma30Contrast({ discountRate: "8" }, [...parRows, "80.00"], ["par", "worth"]),
  // b. A coupon above the discount rate: a premium, yet dearer than it is worth.
  premium: ma30Contrast(
    { discountRate: "6", price: "1100" },
    ["80.00", "336.99", "747.26", "1084.25", "-15.75"],
    ["premium", "notWorth"],
  ),
  // c. The price equals the value: buying makes no difference.
  equalPrice: ma30Contrast({ price: "924.18" }, [...sampleRows, Z], ["discount", "equal"]),
  // d. No discounting: the cash flows at face.
  noDiscount: ma30Contrast(
    { discountRate: "0" },
    ["80.00", "400.00", "1000.00", "1400.00", "480.00"],
    ["premium", "worth"],
  ),
  // e. A zero coupon: only the principal has a value.
  zeroCoupon: ma30Contrast(
    { couponRate: "0" },
    [Z, Z, "620.92", "620.92", "-299.08"],
    ["discount", "notWorth"],
  ),
  // f. One year.
  oneYear: ma30Contrast(
    { years: "1" },
    ["80.00", "72.73", "909.09", "981.82", "61.82"],
    ["discount", "worth"],
  ),
  // g. Thirty years: the principal is worth little today.
  thirtyYears: ma30Contrast(
    { years: "30" },
    ["80.00", "754.15", "57.31", "811.46", "-108.54"],
    ["discount", "notWorth"],
  ),
  // h. Par and priced at face.
  parEqual: ma30Contrast({ discountRate: "8", price: "1000" }, [...parRows, Z], ["par", "equal"]),
  // t1. The coupon is exactly half a cent and rounds up.
  halfCoupon: ma30Contrast(
    { ...tiny, couponRate: "50", discountRate: "0" },
    [C, C, C, "0.02", C],
    ["premium", "worth"],
  ),
  // t2. A higher coupon rate, yet par once V is rounded.
  roundedPar: ma30Contrast(
    { ...tiny, couponRate: "1", discountRate: "0.5" },
    [Z, Z, C, C, Z],
    ["par", "equal"],
  ),
  // t3. PVM rounds to nothing; PVI is the difference.
  roundedPrincipal: ma30Contrast(
    { ...tiny, couponRate: "100", discountRate: "100", years: "30" },
    [C, C, Z, C, Z],
    ["par", "equal"],
  ),
  // w1. The widest value: 31 × M.
  w1: ma30Contrast(
    { faceValue: MAX, couponRate: "100", discountRate: "0", years: "30", price: "0.01" },
    [MAX, "29999999999.70", MAX, "30999999999.69", "30999999999.68"],
    ["premium", "worth"],
  ),
  // w2. The lowest D: −P.
  w2: ma30Contrast(
    { faceValue: "0.01", couponRate: "0", discountRate: "100", years: "30", price: MAX },
    [Z, Z, Z, Z, `-${MAX}`],
    ["discount", "notWorth"],
  ),
  // p1. A price above face value is legal.
  abovePar: ma30Contrast({ price: "1200" }, [...sampleRows, "-275.82"], ["discount", "notWorth"]),
  // The fixed witnesses of premium × equal and par × notWorth.
  premiumEqual: ma30Contrast(
    { discountRate: "6", price: "1084.25" },
    ["80.00", "336.99", "747.26", "1084.25", Z],
    ["premium", "equal"],
  ),
  parNotWorth: ma30Contrast(
    { discountRate: "8", price: "1100" },
    [...parRows, "-100.00"],
    ["par", "notWorth"],
  ),
} as const satisfies Record<string, BondValuationContrast>;

import { roundedUnits } from "./exact-decimal.ts";

// FAMA-53 (D1174 ③, S63 rules 23, 27 and 31): the one place MA-22's claims are decided. The
// calculation (sales-mix-calc.ts) calls it once with its exact facts and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read that field.
// Profit is Q·W − F, so the break-even claim is decided by the signs of W and F alone.

/**
 * The calculation's exact facts in cents. They never leave the calculation: no result, context or
 * answer carries them.
 */
export interface SalesMixExact {
  /** Each product's unit contribution p − v, in product order. */
  readonly margins: readonly bigint[];
  /** W = Σ m·(p − v). */
  readonly compositeMargin: bigint;
  /** S = Σ m·p. */
  readonly compositePrice: bigint;
  readonly fixedCosts: bigint;
  /** T, or null when no target is entered. */
  readonly targetProfit: bigint | null;
}

/** Each claim's values. */
export const salesMixClaimValues = {
  breakEven: ["positive", "zeroFixed", "flatLoss", "growingLoss", "everyVolume", "onlyAtZero"],
  margins: ["allPositive", "someZero", "someNegative"],
  ratio: ["shown", "roundsToZero", "notApplicable"],
  target: ["notEntered", "entered", "equalsBreakEven", "unreachable"],
} as const;
type Values = typeof salesMixClaimValues;

/** What may be said about one result: four enum values and the products (from 1) they name. */
export type SalesMixClaims = { readonly [Key in keyof Values]: Values[Key][number] } & {
  readonly zeroMarginProducts: readonly number[];
  readonly negativeMarginProducts: readonly number[];
};

/** The ratio is shown in hundredths of a percent: 10,000 to the whole. */
const RATIO_UNITS = 10_000n;

/** W > 0, W = 0 or W < 0, each split by F > 0 or F = 0. */
function breakEvenClaim({ compositeMargin: w, fixedCosts: f }: SalesMixExact) {
  const noFixed = f === 0n;
  if (w > 0n) return noFixed ? "zeroFixed" : "positive";
  if (w === 0n) return noFixed ? "everyVolume" : "flatLoss";
  return noFixed ? "onlyAtZero" : "growingLoss";
}

/** The products (from 1) whose unit contribution passes `test`. */
const productsWhere = (margins: readonly bigint[], test: (margin: bigint) => boolean) =>
  margins.flatMap((margin, index) => (test(margin) ? [index + 1] : []));

/** W ≤ 0 has no ratio; a positive one under 0.005% shows as 0.00%. */
function ratioClaim({ compositeMargin: w, compositePrice: s }: SalesMixExact) {
  if (w <= 0n) return "notApplicable";
  return roundedUnits(w * RATIO_UNITS, s) === 0n ? "roundsToZero" : "shown";
}

/** W ≤ 0: profit is at most −F, so only T = 0 with F = 0 is met (at break-even). */
function targetClaim({ compositeMargin: w, fixedCosts: f, targetProfit: t }: SalesMixExact) {
  if (t === null) return "notEntered";
  if (w > 0n) return "entered";
  return f === 0n && t === 0n ? "equalsBreakEven" : "unreachable";
}

/** S63 rule 27: MA-22's only claim gate, called once by the calculation. */
export function salesMixClaims(exact: SalesMixExact): SalesMixClaims {
  const negativeMarginProducts = productsWhere(exact.margins, (margin) => margin < 0n);
  const zeroMarginProducts = productsWhere(exact.margins, (margin) => margin === 0n);
  let margins: SalesMixClaims["margins"] = "allPositive";
  if (negativeMarginProducts.length) margins = "someNegative";
  else if (zeroMarginProducts.length) margins = "someZero";
  return {
    breakEven: breakEvenClaim(exact),
    margins,
    ratio: ratioClaim(exact),
    target: targetClaim(exact),
    zeroMarginProducts,
    negativeMarginProducts,
  };
}

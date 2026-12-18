// FAMA-71 (D1285 ④, S63 rules 23, 27 and 31): the one place MA-30's claims are decided. The
// calculation (bond-valuation-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. All nine branches are
// reachable. Pricing compares the rounded value with face value, so a tiny bond whose exact value
// is within half a cent of face value is at par even when the rates differ (the "取整与平价" rule).

/** Each claim's values. */
export const bondValuationClaimValues = {
  pricing: ["premium", "par", "discount"],
  decision: ["worth", "notWorth", "equal"],
} as const;
type Values = typeof bondValuationClaimValues;
export type BondValuationPricing = Values["pricing"][number];
export type BondValuationDecision = Values["decision"][number];

/** What may be said about one result: how it is valued against face, and whether to buy. */
export interface BondValuationClaims {
  readonly pricing: BondValuationPricing;
  readonly decision: BondValuationDecision;
}

/** The facts the claims rest on, in cents. */
export interface BondValuationExact {
  /** V, rounded once. */
  readonly bondValue: bigint;
  /** M. */
  readonly faceValue: bigint;
  /** P. */
  readonly price: bigint;
}

function bySign<T>(value: bigint, positive: T, negative: T, zero: T): T {
  if (value > 0n) return positive;
  return value < 0n ? negative : zero;
}

/** S63 rule 27: MA-30's only claim gate. */
export function bondValuationClaims(exact: BondValuationExact): BondValuationClaims {
  return {
    pricing: bySign(exact.bondValue - exact.faceValue, "premium", "discount", "par"),
    decision: bySign(exact.bondValue - exact.price, "worth", "notWorth", "equal"),
  };
}

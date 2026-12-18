// FAMA-72 (D1290 ⑤, S63 rules 23, 27 and 31): the one place MA-31's claims are decided. The
// calculation (stock-valuation-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. All six branches are reachable.

/** Each claim's values. */
export const stockValuationClaimValues = {
  growth: ["zero", "constant"],
  decision: ["worth", "notWorth", "equal"],
} as const;
type Values = typeof stockValuationClaimValues;
export type StockValuationGrowth = Values["growth"][number];
export type StockValuationDecision = Values["decision"][number];

/** What may be said about one result: which model values it, and whether to buy. */
export interface StockValuationClaims {
  readonly growth: StockValuationGrowth;
  readonly decision: StockValuationDecision;
}

/** The facts the claims rest on. */
export interface StockValuationExact {
  /** g in basis points; "-0" has already read as 0. */
  readonly growthRate: bigint;
  /** V in cents, rounded once. */
  readonly shareValue: bigint;
  /** P in cents. */
  readonly price: bigint;
}

function bySign<T>(value: bigint, positive: T, negative: T, zero: T): T {
  if (value > 0n) return positive;
  return value < 0n ? negative : zero;
}

/** S63 rule 27: MA-31's only claim gate. */
export function stockValuationClaims(exact: StockValuationExact): StockValuationClaims {
  return {
    growth: exact.growthRate === 0n ? "zero" : "constant",
    decision: bySign(exact.shareValue - exact.price, "worth", "notWorth", "equal"),
  };
}

// FAMA-98 (D1364, S63 rules 23, 27 and 31): the one place FA-48's two claims are decided. The
// calculation (significant-financing-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. Six
// combinations are reachable with the timing (the task book's sample and witnesses a, b, b′, c,
// c′): `applied` only with `equal`, deferred never `above` and advance never `below`.

/** Each claim's values. */
export const significantFinancingClaimValues = {
  expedient: ["applied", "notApplied"],
  price: ["below", "equal", "above"],
} as const;
export type SignificantFinancingExpedient =
  (typeof significantFinancingClaimValues)["expedient"][number];
export type SignificantFinancingPrice = (typeof significantFinancingClaimValues)["price"][number];

/** What may be said about one result: the practical expedient, and the price against K. */
export interface SignificantFinancingClaims {
  readonly expedient: SignificantFinancingExpedient;
  readonly price: SignificantFinancingPrice;
}

/** The exact figures the claims read, both amounts over one denominator. */
export interface SignificantFinancingClaimExact {
  /** Whether the interval is short enough that the financing component is ignored. */
  readonly expedientApplied: boolean;
  /** The transaction price over the shared denominator. */
  readonly price: bigint;
  /** The contract consideration over the same denominator. */
  readonly consideration: bigint;
}

function price({ price, consideration }: SignificantFinancingClaimExact) {
  if (price < consideration) return "below";
  return price > consideration ? "above" : "equal";
}

/**
 * S63 rule 27: FA-48's only claim gate, exact. The price is compared with the consideration in
 * the same exact unit, never as shown values (r3 shows 0.00 and is still `below`).
 */
export function significantFinancingClaims(
  exact: SignificantFinancingClaimExact,
): SignificantFinancingClaims {
  return { expedient: exact.expedientApplied ? "applied" : "notApplied", price: price(exact) };
}

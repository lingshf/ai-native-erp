// FAMA-92 (D1347 ⑤, S63 rules 23, 27 and 31): the one place FA-45's two claims are decided. The
// calculation (customer-loyalty-points-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. All nine
// combinations are reachable (the task book's sample and witnesses a–h).

/** Each claim's values. */
export const customerLoyaltyPointsClaimValues = {
  allocation: ["discounted", "atStandalone", "premium"],
  redemption: ["none", "partial", "complete"],
} as const;
export type CustomerLoyaltyPointsAllocation =
  (typeof customerLoyaltyPointsClaimValues)["allocation"][number];
export type CustomerLoyaltyPointsRedemption =
  (typeof customerLoyaltyPointsClaimValues)["redemption"][number];

/** What may be said about one result: how the price compares, and how far points are redeemed. */
export interface CustomerLoyaltyPointsClaims {
  readonly allocation: CustomerLoyaltyPointsAllocation;
  readonly redemption: CustomerLoyaltyPointsRedemption;
}

/** The exact figures the claims compare. */
export interface CustomerLoyaltyPointsClaimExact {
  /** P and S in one unit (a ten-thousandth of a cent), so S keeps its exact points' share. */
  readonly contractPrice: bigint;
  readonly standaloneTotal: bigint;
  /** R and E, whole points. */
  readonly pointsRedeemed: bigint;
  readonly expectedTotalRedemption: bigint;
}

function allocation({ contractPrice, standaloneTotal }: CustomerLoyaltyPointsClaimExact) {
  if (contractPrice < standaloneTotal) return "discounted";
  return contractPrice === standaloneTotal ? "atStandalone" : "premium";
}

function redemption({ pointsRedeemed, expectedTotalRedemption }: CustomerLoyaltyPointsClaimExact) {
  if (pointsRedeemed === 0n) return "none";
  return pointsRedeemed === expectedTotalRedemption ? "complete" : "partial";
}

/**
 * S63 rule 27: FA-45's only claim gate, exact. P is compared with the exact S, so a price equal
 * to it (c) is `atStandalone`; R is compared with E only after the whole-set rules hold R ≤ E.
 */
export function customerLoyaltyPointsClaims(
  exact: CustomerLoyaltyPointsClaimExact,
): CustomerLoyaltyPointsClaims {
  return { allocation: allocation(exact), redemption: redemption(exact) };
}

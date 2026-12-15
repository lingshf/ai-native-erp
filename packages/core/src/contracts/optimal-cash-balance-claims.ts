// FAMA-61 (D1233 ④, S63 rules 23, 27 and 31): the one place MA-26's claim is decided. The
// calculation (optimal-cash-balance-calc.ts) calls it once with the current balance and the
// rounded C* in cents and puts the answer in `result.claims`; the page, the demo answer and the
// Copilot instruction only read it. The position says nothing about which total cost is lower:
// rounded totals can be equal while the balances differ.

/** The claim's values. */
export const optimalCashBalanceClaimValues = {
  position: ["below", "optimal", "above"],
} as const;

/** What may be said about one result: where the current balance sits against C*. */
export interface OptimalCashBalanceClaims {
  readonly position: (typeof optimalCashBalanceClaimValues)["position"][number];
}

/** S63 rule 27: MA-26's only claim gate; both balances in cents. */
export function optimalCashBalanceClaims({
  current,
  optimum,
}: {
  readonly current: bigint;
  readonly optimum: bigint;
}): OptimalCashBalanceClaims {
  if (current === optimum) return { position: "optimal" };
  return { position: current < optimum ? "below" : "above" };
}

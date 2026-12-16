// FAMA-68 (D1265 ④, S63 rules 23, 27 and 31): the one place MA-28's claims are decided. The
// calculation (dividend-policy-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it. Five of the six branches
// are reachable: with no residual dividend, the fixed payout pays at least as much.

/** Each claim's values. */
export const dividendPolicyClaimValues = {
  residual: ["pays", "none"],
  comparison: ["residual_higher", "fixed_higher", "equal"],
} as const;
type Values = typeof dividendPolicyClaimValues;
export type DividendPolicyResidual = Values["residual"][number];
export type DividendPolicyComparison = Values["comparison"][number];

/** What may be said about one result: whether the residual policy pays, and which pays more. */
export interface DividendPolicyClaims {
  readonly residual: DividendPolicyResidual;
  readonly comparison: DividendPolicyComparison;
}

/** The exact facts the claims rest on, in cents. */
export interface DividendPolicyExact {
  readonly netIncome: bigint;
  /** E: the equity the investment needs. */
  readonly equityNeed: bigint;
  /** Δ = Dr − Dp. */
  readonly difference: bigint;
}

function comparison(difference: bigint): DividendPolicyComparison {
  if (difference > 0n) return "residual_higher";
  return difference < 0n ? "fixed_higher" : "equal";
}

/** S63 rule 27: MA-28's only claim gate. */
export function dividendPolicyClaims(exact: DividendPolicyExact): DividendPolicyClaims {
  return {
    residual: exact.netIncome > exact.equityNeed ? "pays" : "none",
    comparison: comparison(exact.difference),
  };
}

// FAMA-60 (D1232 ③, S63 rules 23, 27 and 31): the one place MA-25's claim is decided. The
// calculation (credit-policy-calc.ts) calls it once with the exact difference in pre-tax profit
// and puts the answer in `result.claims`; the page, the demo answer and the Copilot instruction
// only read it.

/** The claim's values. */
export const creditPolicyClaimValues = {
  decision: ["adopt", "indifferent", "keep"],
} as const;

/** What may be said about one result: whether to adopt the proposed credit policy. */
export interface CreditPolicyClaims {
  readonly decision: (typeof creditPolicyClaimValues)["decision"][number];
}

/** S63 rule 27: MA-25's only claim gate; `delta` is proposed less current, in cents. */
export function creditPolicyClaims({ delta }: { readonly delta: bigint }): CreditPolicyClaims {
  if (delta === 0n) return { decision: "indifferent" };
  return { decision: delta > 0n ? "adopt" : "keep" };
}

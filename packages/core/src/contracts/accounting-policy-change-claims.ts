// FAMA-69 (D1271 ④, S63 rules 23, 27 and 31): the one place FA-36's claims are decided. The
// calculation (accounting-policy-change-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. A
// cumulative effect is `not_determined` exactly when the change is applied prospectively, so 4
// of the 8 method × cumulative cells are unreachable; all 6 method × current cells are reachable.

/** Each claim's values. */
export const accountingPolicyChangeClaimValues = {
  method: ["retrospective_application", "prospective_application"],
  cumulative: ["increase", "decrease", "none", "not_determined"],
  current: ["increase", "decrease", "none"],
} as const;
type Values = typeof accountingPolicyChangeClaimValues;
export type AccountingPolicyChangeMethod = Values["method"][number];
export type AccountingPolicyChangeCumulative = Values["cumulative"][number];
export type AccountingPolicyChangeCurrent = Values["current"][number];

/** What may be said about one result: the method, the cumulative effect, this year's effect. */
export interface AccountingPolicyChangeClaims {
  readonly method: AccountingPolicyChangeMethod;
  readonly cumulative: AccountingPolicyChangeCumulative;
  readonly current: AccountingPolicyChangeCurrent;
}

/** The exact facts the claims rest on. */
export interface AccountingPolicyChangeExact {
  /** The cumulative effect C in cents; null when it is not computed (prospective application). */
  readonly cumulativeEffect: bigint | null;
  /** This year's net profit effect N2 in cents. */
  readonly currentNetProfitEffect: bigint;
}

function direction(cents: bigint): AccountingPolicyChangeCurrent {
  if (cents > 0n) return "increase";
  return cents < 0n ? "decrease" : "none";
}

/** S63 rule 27: FA-36's only claim gate. */
export function accountingPolicyChangeClaims(
  exact: AccountingPolicyChangeExact,
): AccountingPolicyChangeClaims {
  const prospective = exact.cumulativeEffect === null;
  return {
    method: prospective ? "prospective_application" : "retrospective_application",
    cumulative: prospective ? "not_determined" : direction(exact.cumulativeEffect),
    current: direction(exact.currentNetProfitEffect),
  };
}

// FAMA-90 (D1340, S63 rules 23, 27 and 31): the one place FA-44's two claims are decided. The
// calculation (variable-consideration-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. All six
// combinations are reachable (the task book's witnesses a–g and the sample).

/** Each claim's values. */
export const variableConsiderationClaimValues = {
  constraint: ["binding", "notBinding"],
  methodGap: ["expectedHigher", "mostLikelyHigher", "equal"],
} as const;
export type VariableConsiderationConstraint =
  (typeof variableConsiderationClaimValues)["constraint"][number];
export type VariableConsiderationMethodGap =
  (typeof variableConsiderationClaimValues)["methodGap"][number];

/** What may be said about one result: whether the limit binds, and which estimate is higher. */
export interface VariableConsiderationClaims {
  readonly constraint: VariableConsiderationConstraint;
  readonly methodGap: VariableConsiderationMethodGap;
}

/** The exact figures the claims compare, all in the same unit (a ten-thousandth of a cent). */
export interface VariableConsiderationClaimExact {
  readonly expectedValue: bigint;
  readonly mostLikely: bigint;
  /** X, the chosen method's estimate. */
  readonly estimate: bigint;
  /** C, the constraint limit. */
  readonly constraintAmount: bigint;
}

/**
 * S63 rule 27: FA-44's only claim gate, exact. A limit below the estimate (C < X) binds, even
 * when the amount left out shows as 0.00 (z′); a limit equal to it does not (h). The expected
 * value is compared with the most likely amount before either is rounded.
 */
export function variableConsiderationClaims(
  exact: VariableConsiderationClaimExact,
): VariableConsiderationClaims {
  const { expectedValue, mostLikely } = exact;
  return {
    constraint: exact.constraintAmount < exact.estimate ? "binding" : "notBinding",
    methodGap:
      expectedValue > mostLikely
        ? "expectedHigher"
        : expectedValue < mostLikely
          ? "mostLikelyHigher"
          : "equal",
  };
}

// FAMA-67 (D1263, S63 rules 23, 27 and 31): the one place FA-35's claims are decided. The
// calculation (error-correction-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it. All six branches are
// reachable.

/** Each claim's values. */
export const errorCorrectionClaimValues = {
  method: ["retrospective_restatement", "current_period"],
  effect: ["profit_overstated", "profit_understated", "none"],
} as const;
type Values = typeof errorCorrectionClaimValues;
export type ErrorCorrectionMethod = Values["method"][number];
export type ErrorCorrectionEffect = Values["effect"][number];

/** What may be said about one result: the correction method and the prior profit's error. */
export interface ErrorCorrectionClaims {
  readonly method: ErrorCorrectionMethod;
  readonly effect: ErrorCorrectionEffect;
}

/** The exact facts the claims rest on. */
export interface ErrorCorrectionExact {
  readonly material: boolean;
  /** The expense adjustment before tax in cents, D = C − B. */
  readonly expenseAdjustment: bigint;
}

function effect(expenseAdjustment: bigint): ErrorCorrectionEffect {
  if (expenseAdjustment > 0n) return "profit_overstated";
  return expenseAdjustment < 0n ? "profit_understated" : "none";
}

/** S63 rule 27: FA-35's only claim gate. */
export function errorCorrectionClaims(exact: ErrorCorrectionExact): ErrorCorrectionClaims {
  return {
    method: exact.material ? "retrospective_restatement" : "current_period",
    effect: effect(exact.expenseAdjustment),
  };
}

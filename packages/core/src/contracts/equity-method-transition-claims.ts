// FAMA-86 (D1331 ⑤, S63 rules 23, 27 and 31): the one place FA-42's two claims are decided. The
// calculation (equity-method-transition-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. All nine
// combinations are reachable (the task book's witnesses).

/** Each claim's values. */
export const equityMethodTransitionClaimValues = {
  initialDifference: ["goodwill", "bargain", "none"],
  disposal: ["gain", "loss", "none"],
} as const;
export type EquityMethodTransitionInitialDifference =
  (typeof equityMethodTransitionClaimValues)["initialDifference"][number];
export type EquityMethodTransitionDisposal =
  (typeof equityMethodTransitionClaimValues)["disposal"][number];

/** What may be said about one result: the initial cost against the share, and the disposal. */
export interface EquityMethodTransitionClaims {
  readonly initialDifference: EquityMethodTransitionInitialDifference;
  readonly disposal: EquityMethodTransitionDisposal;
}

/**
 * S63 rule 27: FA-42's only claim gate, in cents. Remaining cost above the retained share of the
 * acquisition-date fair net assets is goodwill, below it a bargain; proceeds above the carrying
 * amount sold are a gain (`disposalGain` > 0), below it a loss.
 */
export function equityMethodTransitionClaims(
  costLessShare: bigint,
  disposalGain: bigint,
): EquityMethodTransitionClaims {
  return {
    initialDifference: costLessShare > 0n ? "goodwill" : costLessShare < 0n ? "bargain" : "none",
    disposal: disposalGain > 0n ? "gain" : disposalGain < 0n ? "loss" : "none",
  };
}

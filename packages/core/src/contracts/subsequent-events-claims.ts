// FAMA-66 (D1261 ④, S63 rules 23, 27 and 31): the one place FA-34's claims are decided. The
// calculation (subsequent-events-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it.

/** Each claim's values. */
export const subsequentEventsClaimValues = {
  classification: ["adjusting", "non_adjusting"],
  effect: ["loss_increase", "loss_decrease", "none"],
} as const;
type Values = typeof subsequentEventsClaimValues;
export type SubsequentEventsClassification = Values["classification"][number];
export type SubsequentEventsEffect = Values["effect"][number];

/** What may be said about one result: adjusting or not, and the direction of the loss change. */
export interface SubsequentEventsClaims {
  readonly classification: SubsequentEventsClassification;
  readonly effect: SubsequentEventsEffect;
}

/** The exact facts the claims rest on. */
export interface SubsequentEventsExact {
  readonly conditionExisted: boolean;
  /** The prior-year loss adjustment before tax in cents, D; zero for a non-adjusting event. */
  readonly lossAdjustment: bigint;
}

function effect(lossAdjustment: bigint): SubsequentEventsEffect {
  if (lossAdjustment > 0n) return "loss_increase";
  return lossAdjustment < 0n ? "loss_decrease" : "none";
}

/** S63 rule 27: FA-34's only claim gate. */
export function subsequentEventsClaims(exact: SubsequentEventsExact): SubsequentEventsClaims {
  return {
    classification: exact.conditionExisted ? "adjusting" : "non_adjusting",
    effect: effect(exact.lossAdjustment),
  };
}

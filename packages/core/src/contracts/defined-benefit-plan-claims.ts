// FAMA-84 (D1326 ⑤, S63 rules 23, 27 and 31): the one place FA-41's claim is decided. The
// calculation (defined-benefit-plan-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. The
// remeasurement in other comprehensive income is a loss below zero, a gain above it and none at
// zero; all three are reachable.

/** The claim's values. */
export const definedBenefitPlanClaimValues = {
  remeasurement: ["loss", "gain", "none"],
} as const;
export type DefinedBenefitPlanRemeasurement =
  (typeof definedBenefitPlanClaimValues)["remeasurement"][number];

/** What may be said about one result: the direction of the remeasurement. */
export interface DefinedBenefitPlanClaims {
  readonly remeasurement: DefinedBenefitPlanRemeasurement;
}

/** S63 rule 27: FA-41's only claim gate, on the remeasurement in cents (a gain is positive). */
export function definedBenefitPlanClaims(
  otherComprehensiveIncome: bigint,
): DefinedBenefitPlanClaims {
  if (otherComprehensiveIncome < 0n) return { remeasurement: "loss" };
  return { remeasurement: otherComprehensiveIncome > 0n ? "gain" : "none" };
}

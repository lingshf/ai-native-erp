import type { ShortTermFinancingUnits } from "./short-term-financing-fields.ts";

// FAMA-81 (D1319 ⑤, S63 rules 23, 27 and 31): the one place MA-37's claim is decided. The
// calculation (short-term-financing-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. The claim
// compares the cost of forgoing the discount C = d ÷ (1 − d) × 360 ÷ (N − D) with the effective
// loan rate E = r ÷ (1 − k) by whole-number cross-multiplication, never on the shown values: both
// may show 18.18% while C is above E (case b′).

/** The claim's values. */
export const shortTermFinancingClaimValues = {
  financing: ["borrowToTakeDiscount", "forgoDiscount", "indifferent"],
} as const;
export type ShortTermFinancingChoice = (typeof shortTermFinancingClaimValues)["financing"][number];

/** What may be said about one result: borrow to take the discount, or forgo it. */
export interface ShortTermFinancingClaims {
  readonly financing: ShortTermFinancingChoice;
}

export const ONE = 10_000n;
export const DAYS_IN_YEAR = 360n;

/**
 * S63 rule 27: MA-37's only claim gate, for input that keeps the whole-set rule (N > D). C > E
 * exactly when d · 360 · (10^4 − k) > r · (10^4 − d) · (N − D); both sides stay below 3.65 × 10^10.
 */
export function shortTermFinancingClaims(units: ShortTermFinancingUnits): ShortTermFinancingClaims {
  const forgoSide = units.discountRate * DAYS_IN_YEAR * (ONE - units.compensatingBalance);
  const loanSide =
    units.loanRate * (ONE - units.discountRate) * (units.creditDays - units.discountDays);
  if (forgoSide > loanSide) return { financing: "borrowToTakeDiscount" };
  return { financing: forgoSide < loanSide ? "forgoDiscount" : "indifferent" };
}

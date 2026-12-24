import { SALES_WITH_RIGHT_OF_RETURN_PERCENT } from "./sales-with-right-of-return-fields.ts";

// FAMA-94 (D1352, S63 rules 23, 27 and 31): the one place FA-46's two claims are decided. The
// calculation (sales-with-right-of-return-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. All nine
// combinations are reachable (the task book's sample and witnesses a–h).

/** Each claim's values. */
export const salesWithRightOfReturnClaimValues = {
  reestimate: ["lower", "unchanged", "higher"],
  settlement: ["fewer", "asExpected", "more"],
} as const;
export type SalesWithRightOfReturnReestimate =
  (typeof salesWithRightOfReturnClaimValues)["reestimate"][number];
export type SalesWithRightOfReturnSettlement =
  (typeof salesWithRightOfReturnClaimValues)["settlement"][number];

/** What may be said about one result: how the rate was revised, and how returns came out. */
export interface SalesWithRightOfReturnClaims {
  readonly reestimate: SalesWithRightOfReturnReestimate;
  readonly settlement: SalesWithRightOfReturnSettlement;
}

/** The exact figures the claims compare: rates in 0.01%, units whole. */
export interface SalesWithRightOfReturnClaimExact {
  readonly quantitySold: bigint;
  readonly expectedReturnRate: bigint;
  readonly revisedReturnRate: bigint;
  readonly unitsReturned: bigint;
}

function reestimate({ expectedReturnRate, revisedReturnRate }: SalesWithRightOfReturnClaimExact) {
  if (revisedReturnRate < expectedReturnRate) return "lower";
  return revisedReturnRate === expectedReturnRate ? "unchanged" : "higher";
}

/** k × 100% against n × r1, both in units × 0.01%, so a fractional expected count stays exact. */
function settlement(exact: SalesWithRightOfReturnClaimExact) {
  const returned = exact.unitsReturned * SALES_WITH_RIGHT_OF_RETURN_PERCENT;
  const expected = exact.quantitySold * exact.revisedReturnRate;
  if (returned < expected) return "fewer";
  return returned === expected ? "asExpected" : "more";
}

/**
 * S63 rule 27: FA-46's only claim gate, exact. The rates are compared as typed; the units
 * returned are compared with the exact count expected at the revised rate, never a shown one.
 */
export function salesWithRightOfReturnClaims(
  exact: SalesWithRightOfReturnClaimExact,
): SalesWithRightOfReturnClaims {
  return { reestimate: reestimate(exact), settlement: settlement(exact) };
}

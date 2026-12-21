import {
  type BusinessCombinationControlType,
  businessCombinationControlTypes,
} from "./business-combination-fields.ts";

// FAMA-79 (D1315 ⑤, S63 rules 23, 27 and 31): the one place FA-39's claims are decided. The
// calculation (business-combination-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. The type
// is the page's choice; the consideration is compared with the share the type measures (the fair
// value share when not under common control, the book share under it), a tie counting as
// `notExceeds`. All four cells are reachable.

/** Each claim's values. */
export const businessCombinationClaimValues = {
  controlType: businessCombinationControlTypes,
  consideration: ["exceeds", "notExceeds"],
} as const;
export type BusinessCombinationConsideration =
  (typeof businessCombinationClaimValues)["consideration"][number];

/** What may be said about one result: the type and whether the price exceeds the share. */
export interface BusinessCombinationClaims {
  readonly controlType: BusinessCombinationControlType;
  readonly consideration: BusinessCombinationConsideration;
}

/** S63 rule 27: FA-39's only claim gate, in cents; a price equal to the share does not exceed it. */
export function businessCombinationClaims(
  controlType: BusinessCombinationControlType,
  consideration: bigint,
  share: bigint,
): BusinessCombinationClaims {
  return { controlType, consideration: consideration > share ? "exceeds" : "notExceeds" };
}

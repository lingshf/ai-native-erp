import { type BondValuationFigures, bondValuationFigures } from "./bond-valuation-calc.ts";
import {
  type BondValuationFieldIssue,
  type BondValuationInput,
  bondValuationFieldIssues,
  bondValuationUnits,
} from "./bond-valuation-fields.ts";

// FAMA-71 (D1285): MA-30's bond valuation with yearly coupons and the principal repaid at
// maturity. A subpath export of its own (D814): the page calculates in the browser and the
// `bondValuation` interpret scope recomputes on the server with the same code. The field rules
// are -fields.ts, the wire schema -schema.ts, the calculation -calc.ts and the claim gate
// -claims.ts.

/** Some field is empty, malformed or out of range. */
export interface BondValuationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly BondValuationFieldIssue[];
}
export type BondValuationResult = BondValuationFigures | BondValuationFieldProblems;

/** MA-30's figures and claims, or the field problems. */
export function calculateBondValuation(input: BondValuationInput): BondValuationResult {
  const issues = bondValuationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return bondValuationFigures(bondValuationUnits(input));
}

export type { BondValuationCents, BondValuationFigures } from "./bond-valuation-calc.ts";
export {
  type BondValuationClaimFigures,
  type BondValuationClaimSource,
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationTeaching,
  type ClaimLanguage,
} from "./bond-valuation-claim-text.ts";
export {
  type BondValuationClaims,
  type BondValuationDecision,
  type BondValuationPricing,
  bondValuationClaimValues,
} from "./bond-valuation-claims.ts";
export {
  BOND_VALUATION_MAX_TEXT,
  type BondValuationField,
  type BondValuationFieldCode,
  type BondValuationFieldIssue,
  type BondValuationInput,
  bondValuationFieldIssue,
  bondValuationFieldIssues,
  bondValuationFieldRange,
  bondValuationFields,
  bondValuationFieldText,
  bondValuationFieldUnits,
  bondValuationText,
} from "./bond-valuation-fields.ts";

import {
  type BusinessCombinationFigures,
  businessCombinationFigures,
} from "./business-combination-calc.ts";
import {
  type BusinessCombinationFieldIssue,
  type BusinessCombinationInput,
  businessCombinationFieldIssues,
  businessCombinationUnits,
} from "./business-combination-fields.ts";

// FAMA-79 (D1315): FA-39's business combination, a controlling interest bought for cash, under
// common control or not. A subpath export of its own (D814): the page calculates in the browser
// and the `businessCombination` interpret scope recomputes on the server with the same code. The
// field rules are -fields.ts, the wire schema -schema.ts, the calculation -calc.ts and the claim
// gate -claims.ts.

/** Some field is empty, malformed or out of range. */
export interface BusinessCombinationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly BusinessCombinationFieldIssue[];
}
export type BusinessCombinationResult =
  | BusinessCombinationFigures
  | BusinessCombinationFieldProblems;

/** FA-39's figures and claims, or the field problems; there is no whole-set rule. */
export function calculateBusinessCombination(
  input: BusinessCombinationInput,
): BusinessCombinationResult {
  const issues = businessCombinationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return businessCombinationFigures(businessCombinationUnits(input));
}

export type {
  BusinessCombinationAccount,
  BusinessCombinationEntry,
  BusinessCombinationFigures,
} from "./business-combination-calc.ts";
export {
  type BusinessCombinationClaimFigures,
  type BusinessCombinationClaimInputs,
  type BusinessCombinationClaimSource,
  type ClaimLanguage,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  businessCombinationTeaching,
} from "./business-combination-claim-text.ts";
export {
  type BusinessCombinationClaims,
  type BusinessCombinationConsideration,
  businessCombinationClaimValues,
} from "./business-combination-claims.ts";
export {
  BUSINESS_COMBINATION_MAX_TEXT,
  type BusinessCombinationControlType,
  type BusinessCombinationField,
  type BusinessCombinationFieldCode,
  type BusinessCombinationFieldIssue,
  type BusinessCombinationInput,
  type BusinessCombinationNumberField,
  businessCombinationControlTypes,
  businessCombinationFieldIssue,
  businessCombinationFieldIssues,
  businessCombinationFieldRange,
  businessCombinationFieldText,
  businessCombinationFieldUnits,
  businessCombinationFields,
  businessCombinationNumberFields,
  businessCombinationText,
} from "./business-combination-fields.ts";

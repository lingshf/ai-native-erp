import {
  type EnterpriseValuationFigures,
  type EnterpriseValuationInvalid,
  enterpriseValuationFigures,
  enterpriseValuationRuleCodes,
} from "./enterprise-valuation-calc.ts";
import {
  type EnterpriseValuationFieldIssue,
  type EnterpriseValuationInput,
  enterpriseValuationFieldIssues,
  enterpriseValuationUnits,
} from "./enterprise-valuation-fields.ts";

// FAMA-73 (D1299): MA-32's entity discounted-cash-flow valuation. A subpath export of its own
// (D814): the page calculates in the browser and the `enterpriseValuation` interpret scope
// recomputes on the server with the same code. The field rules are -fields.ts, the wire schema
// -schema.ts, the calculation and whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface EnterpriseValuationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly EnterpriseValuationFieldIssue[];
}
export type EnterpriseValuationResult =
  | EnterpriseValuationFigures
  | EnterpriseValuationInvalid
  | EnterpriseValuationFieldProblems;

/** MA-32's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateEnterpriseValuation(
  input: EnterpriseValuationInput,
): EnterpriseValuationResult {
  const issues = enterpriseValuationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = enterpriseValuationUnits(input);
  const codes = enterpriseValuationRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return enterpriseValuationFigures(units);
}

export type {
  EnterpriseValuationCents,
  EnterpriseValuationFigures,
  EnterpriseValuationInvalid,
  EnterpriseValuationRuleCode,
} from "./enterprise-valuation-calc.ts";
export {
  type ClaimLanguage,
  type EnterpriseValuationClaimFigures,
  type EnterpriseValuationClaimSource,
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationTeaching,
} from "./enterprise-valuation-claim-text.ts";
export {
  type EnterpriseValuationClaims,
  type EnterpriseValuationEquity,
  type EnterpriseValuationTerminal,
  enterpriseValuationClaimValues,
} from "./enterprise-valuation-claims.ts";
export {
  ENTERPRISE_VALUATION_MAX_TEXT,
  type EnterpriseValuationField,
  type EnterpriseValuationFieldCode,
  type EnterpriseValuationFieldIssue,
  type EnterpriseValuationInput,
  enterpriseValuationFieldIssue,
  enterpriseValuationFieldIssues,
  enterpriseValuationFieldRange,
  enterpriseValuationFieldSigned,
  enterpriseValuationFields,
  enterpriseValuationFieldText,
  enterpriseValuationFieldUnits,
  enterpriseValuationText,
} from "./enterprise-valuation-fields.ts";

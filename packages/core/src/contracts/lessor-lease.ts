import {
  type LessorLeaseFigures,
  type LessorLeaseInvalid,
  lessorLeaseFigures,
  lessorLeaseRuleCodes,
} from "./lessor-lease-calc.ts";
import {
  type LessorLeaseFieldIssue,
  type LessorLeaseInput,
  lessorLeaseFieldIssues,
  lessorLeaseUnits,
} from "./lessor-lease-fields.ts";

// FAMA-75 (D1309): FA-38's lessor lease, finance or operating. A subpath export of its own
// (D814): the page calculates in the browser and the `lessorLease` interpret scope recomputes on
// the server with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the
// calculation and whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface LessorLeaseFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly LessorLeaseFieldIssue[];
}
export type LessorLeaseResult = LessorLeaseFigures | LessorLeaseInvalid | LessorLeaseFieldProblems;

/** FA-38's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateLessorLease(input: LessorLeaseInput): LessorLeaseResult {
  const issues = lessorLeaseFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = lessorLeaseUnits(input);
  const codes = lessorLeaseRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return lessorLeaseFigures(units);
}

export type {
  LessorLeaseFigures,
  LessorLeaseInvalid,
  LessorLeaseRow,
  LessorLeaseRuleCode,
} from "./lessor-lease-calc.ts";
export {
  type ClaimLanguage,
  type LessorLeaseClaimFigures,
  type LessorLeaseClaimInputs,
  type LessorLeaseClaimSource,
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseDetailText,
  lessorLeaseTeaching,
} from "./lessor-lease-claim-text.ts";
export {
  type LessorLeaseClaims,
  type LessorLeaseClassification,
  type LessorLeaseTest,
  lessorLeaseClaimValues,
} from "./lessor-lease-claims.ts";
export {
  LESSOR_LEASE_MAX_TEXT,
  type LessorLeaseField,
  type LessorLeaseFieldCode,
  type LessorLeaseFieldIssue,
  type LessorLeaseInput,
  lessorLeaseFieldIssue,
  lessorLeaseFieldIssues,
  lessorLeaseFieldRange,
  lessorLeaseFieldText,
  lessorLeaseFieldUnits,
  lessorLeaseFieldWhole,
  lessorLeaseFields,
  lessorLeaseText,
} from "./lessor-lease-fields.ts";

import { type ErrorCorrectionFigures, errorCorrectionFigures } from "./error-correction-calc.ts";
import {
  type ErrorCorrectionFieldIssue,
  type ErrorCorrectionInput,
  errorCorrectionFieldIssues,
  errorCorrectionUnits,
} from "./error-correction-fields.ts";

// FAMA-67 (D1263): FA-35's correction of a prior-period expense error (CAS 28). A subpath export
// of its own (D814): the page calculates in the browser and the `errorCorrection` interpret
// scope recomputes on the server with the same code. The field rules are -fields.ts, the wire
// schema -schema.ts, the calculation -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range. */
export interface ErrorCorrectionFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ErrorCorrectionFieldIssue[];
}
export type ErrorCorrectionResult = ErrorCorrectionFigures | ErrorCorrectionFieldProblems;

/** FA-35's figures and claims, or the field problems; there is no whole-set rule. */
export function calculateErrorCorrection(input: ErrorCorrectionInput): ErrorCorrectionResult {
  const issues = errorCorrectionFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return errorCorrectionFigures(errorCorrectionUnits(input));
}

export type { ErrorCorrectionFigures } from "./error-correction-calc.ts";
export {
  type ClaimLanguage,
  type ErrorCorrectionClaimFigures,
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
  errorCorrectionTeaching,
} from "./error-correction-claim-text.ts";
export {
  type ErrorCorrectionClaims,
  type ErrorCorrectionMethod,
  type ErrorCorrectionEffect,
  errorCorrectionClaimValues,
} from "./error-correction-claims.ts";
export {
  ERROR_CORRECTION_MAX_TEXT,
  type ErrorCorrectionMateriality,
  type ErrorCorrectionField,
  type ErrorCorrectionFieldCode,
  type ErrorCorrectionFieldIssue,
  type ErrorCorrectionInput,
  errorCorrectionMaterialities,
  errorCorrectionFieldIssue,
  errorCorrectionFieldIssues,
  errorCorrectionFields,
  errorCorrectionFieldText,
  errorCorrectionFieldUnits,
  errorCorrectionText,
} from "./error-correction-fields.ts";

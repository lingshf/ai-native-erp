import {
  type WorkingCapitalFinancingFigures,
  type WorkingCapitalFinancingInvalid,
  workingCapitalFinancingFigures,
} from "./working-capital-financing-calc.ts";
import {
  type WorkingCapitalFinancingFieldIssue,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingFieldIssues,
  workingCapitalFinancingUnits,
} from "./working-capital-financing-fields.ts";

// FAMA-91 (D1341): MA-42's working capital financing strategy: from long-term assets, permanent
// and temporary current assets and the three long-term sources, the temporary debt or idle funds
// and the long-term funding ratio at the trough and the peak, and the strategy the trough ratio
// shows (matching, conservative, aggressive). A subpath export of its own (D814): the page
// calculates in the browser and the `workingCapitalFinancing` interpret scope recomputes on the
// server with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the
// rules and shown figures -calc.ts, the claims -claims.ts and the sentences -claim-text.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface WorkingCapitalFinancingFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly WorkingCapitalFinancingFieldIssue[];
}
export type WorkingCapitalFinancingResult =
  | WorkingCapitalFinancingFigures
  | WorkingCapitalFinancingInvalid
  | WorkingCapitalFinancingFieldProblems;

/** MA-42's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateWorkingCapitalFinancing(
  input: WorkingCapitalFinancingInput,
): WorkingCapitalFinancingResult {
  const issues = workingCapitalFinancingFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return workingCapitalFinancingFigures(workingCapitalFinancingUnits(input));
}

export {
  type WorkingCapitalFinancingFigures,
  type WorkingCapitalFinancingInvalid,
  type WorkingCapitalFinancingPoint,
  type WorkingCapitalFinancingPointFigures,
  type WorkingCapitalFinancingRuleCode,
  workingCapitalFinancingPoints,
  workingCapitalFinancingRuleCodes,
} from "./working-capital-financing-calc.ts";
export {
  type ClaimLanguage,
  type WorkingCapitalFinancingClaimFigures,
  type WorkingCapitalFinancingClaimSource,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingFactsText,
  workingCapitalFinancingMethodText,
  workingCapitalFinancingTeaching,
} from "./working-capital-financing-claim-text.ts";
export {
  type WorkingCapitalFinancingClaims,
  type WorkingCapitalFinancingPeakBorrowing,
  type WorkingCapitalFinancingStrategy,
  workingCapitalFinancingClaimValues,
} from "./working-capital-financing-claims.ts";
export {
  WORKING_CAPITAL_FINANCING_MAX_TEXT,
  type WorkingCapitalFinancingField,
  type WorkingCapitalFinancingFieldCode,
  type WorkingCapitalFinancingFieldIssue,
  type WorkingCapitalFinancingInput,
  type WorkingCapitalFinancingSourceField,
  workingCapitalFinancingAssetFields,
  workingCapitalFinancingFieldIssue,
  workingCapitalFinancingFieldIssues,
  workingCapitalFinancingFieldRange,
  workingCapitalFinancingFieldText,
  workingCapitalFinancingFields,
  workingCapitalFinancingSourceFields,
  workingCapitalFinancingText,
} from "./working-capital-financing-fields.ts";

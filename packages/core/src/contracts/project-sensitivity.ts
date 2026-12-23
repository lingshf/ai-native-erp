import {
  type ProjectSensitivityFigures,
  type ProjectSensitivityInvalid,
  projectSensitivityFigures,
} from "./project-sensitivity-calc.ts";
import {
  type ProjectSensitivityFieldIssue,
  type ProjectSensitivityInput,
  projectSensitivityFieldIssues,
  projectSensitivityUnits,
} from "./project-sensitivity-fields.ts";

// FAMA-87 (D1332): MA-40's investment project sensitivity analysis: the level after-tax operating
// cash flow and NPV, each variable's break-even value by the max-min method, and each variable's
// sensitivity coefficient for a +10% change alone. A subpath export of its own (D814): the page
// calculates in the browser and the `projectSensitivity` interpret scope recomputes on the server
// with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the calculation
// and whole-set rules -calc.ts and the claim gate -claims.ts. MA-6's capital budgeting code is
// neither called nor changed.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface ProjectSensitivityFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ProjectSensitivityFieldIssue[];
}
export type ProjectSensitivityResult =
  | ProjectSensitivityFigures
  | ProjectSensitivityInvalid
  | ProjectSensitivityFieldProblems;

/** MA-40's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateProjectSensitivity(
  input: ProjectSensitivityInput,
): ProjectSensitivityResult {
  const issues = projectSensitivityFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return projectSensitivityFigures(projectSensitivityUnits(input));
}

export {
  type ProjectSensitivityFigures,
  type ProjectSensitivityInvalid,
  type ProjectSensitivityRuleCode,
  type ProjectSensitivityVariableRow,
  projectSensitivityAnnuity,
  projectSensitivityRuleCodes,
} from "./project-sensitivity-calc.ts";
export {
  type ClaimLanguage,
  type ProjectSensitivityClaimFigures,
  type ProjectSensitivityClaimSource,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityTeaching,
  projectSensitivityVariableList,
} from "./project-sensitivity-claim-text.ts";
export {
  type ProjectSensitivityAdverseKind,
  type ProjectSensitivityClaims,
  type ProjectSensitivityRunnerUp,
  type ProjectSensitivityVariable,
  projectSensitivityClaimValues,
  projectSensitivityVariables,
} from "./project-sensitivity-claims.ts";
export {
  PROJECT_SENSITIVITY_MAX_TEXT,
  type ProjectSensitivityField,
  type ProjectSensitivityFieldCode,
  type ProjectSensitivityFieldIssue,
  type ProjectSensitivityInput,
  projectSensitivityAmountFields,
  projectSensitivityFieldIssue,
  projectSensitivityFieldIssues,
  projectSensitivityFieldRange,
  projectSensitivityFieldText,
  projectSensitivityFieldWhole,
  projectSensitivityFields,
  projectSensitivityText,
} from "./project-sensitivity-fields.ts";

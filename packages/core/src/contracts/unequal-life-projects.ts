import {
  type UnequalLifeProjectsFigures,
  type UnequalLifeProjectsInvalid,
  unequalLifeProjectsFigures,
} from "./unequal-life-projects-calc.ts";
import {
  type UnequalLifeProjectsFieldIssue,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsFieldIssues,
  unequalLifeProjectsUnits,
} from "./unequal-life-projects-fields.ts";

// FAMA-97 (D1362): MA-45's mutually exclusive projects with unequal lives: from each project's
// investment, annual cash flow and life and the cost of capital, each project's annuity factor,
// net present value and equivalent annuity, the common period and each project's value repeated
// over it, and which project the equivalent annuities choose. A subpath export of its own (D814):
// the page calculates in the browser and the `unequalLifeProjects` interpret scope recomputes on
// the server with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the
// rule and shown figures -calc.ts, the claims -claims.ts and the sentences -claim-text.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface UnequalLifeProjectsFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly UnequalLifeProjectsFieldIssue[];
}
export type UnequalLifeProjectsResult =
  | UnequalLifeProjectsFigures
  | UnequalLifeProjectsInvalid
  | UnequalLifeProjectsFieldProblems;

/** MA-45's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateUnequalLifeProjects(
  input: UnequalLifeProjectsInput,
): UnequalLifeProjectsResult {
  const issues = unequalLifeProjectsFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return unequalLifeProjectsFigures(unequalLifeProjectsUnits(input));
}

export {
  type UnequalLifeProjectsFigures,
  type UnequalLifeProjectsInvalid,
  type UnequalLifeProjectsProjectFigures,
  type UnequalLifeProjectsRuleCode,
  unequalLifeProjectsRuleCodes,
} from "./unequal-life-projects-calc.ts";
export {
  type ClaimLanguage,
  type UnequalLifeProjectsClaimFigures,
  type UnequalLifeProjectsClaimSource,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsCloseText,
  unequalLifeProjectsFactsText,
  unequalLifeProjectsMethodText,
  unequalLifeProjectsTeaching,
} from "./unequal-life-projects-claim-text.ts";
export {
  type UnequalLifeProjectsChoice,
  type UnequalLifeProjectsClaims,
  type UnequalLifeProjectsNaive,
  unequalLifeProjectsClaimValues,
} from "./unequal-life-projects-claims.ts";
export {
  UNEQUAL_LIFE_PROJECTS_MAX_TEXT,
  type UnequalLifeProjectsField,
  type UnequalLifeProjectsFieldCode,
  type UnequalLifeProjectsFieldGroup,
  type UnequalLifeProjectsFieldIssue,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsFieldGroups,
  unequalLifeProjectsFieldIssue,
  unequalLifeProjectsFieldIssues,
  unequalLifeProjectsFieldRange,
  unequalLifeProjectsFieldText,
  unequalLifeProjectsFieldWhole,
  unequalLifeProjectsFields,
  unequalLifeProjectsText,
} from "./unequal-life-projects-fields.ts";

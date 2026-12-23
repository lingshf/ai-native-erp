import {
  type VariableConsiderationFigures,
  type VariableConsiderationInvalid,
  variableConsiderationFigures,
  variableConsiderationRuleCodes,
} from "./variable-consideration-calc.ts";
import {
  type VariableConsiderationFieldIssue,
  type VariableConsiderationInput,
  variableConsiderationFieldIssues,
  variableConsiderationUnits,
} from "./variable-consideration-fields.ts";

// FAMA-90 (D1340): FA-44's variable consideration: the expected value and the most likely amount
// of three possible outcomes, the estimate by the chosen method, and how much of it the
// constraint lets into the transaction price. It only calculates; nothing is posted. A subpath
// export of its own (D814): the page calculates in the browser and the `variableConsideration`
// interpret scope recomputes on the server with the same code. The field rules are -fields.ts,
// the wire schema -schema.ts, the calculation and whole-set rules -calc.ts and the claim gate
// -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface VariableConsiderationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly VariableConsiderationFieldIssue[];
}
export type VariableConsiderationResult =
  | VariableConsiderationFigures
  | VariableConsiderationInvalid
  | VariableConsiderationFieldProblems;

/** FA-44's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateVariableConsideration(
  input: VariableConsiderationInput,
): VariableConsiderationResult {
  const issues = variableConsiderationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = variableConsiderationUnits(input);
  const codes = variableConsiderationRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return variableConsiderationFigures(units);
}

export type {
  VariableConsiderationFigures,
  VariableConsiderationInvalid,
  VariableConsiderationRuleCode,
  VariableConsiderationWeighted,
} from "./variable-consideration-calc.ts";
export {
  type ClaimLanguage,
  type VariableConsiderationClaimFigures,
  type VariableConsiderationClaimSource,
  variableConsiderationClaimFigures,
  variableConsiderationClaimText,
  variableConsiderationMethodName,
  variableConsiderationTeaching,
} from "./variable-consideration-claim-text.ts";
export {
  type VariableConsiderationClaims,
  type VariableConsiderationConstraint,
  type VariableConsiderationMethodGap,
  variableConsiderationClaimValues,
} from "./variable-consideration-claims.ts";
export {
  VARIABLE_CONSIDERATION_DEFAULT_METHOD,
  VARIABLE_CONSIDERATION_MAX_AMOUNT,
  VARIABLE_CONSIDERATION_MAX_TEXT,
  VARIABLE_CONSIDERATION_PERCENT,
  type VariableConsiderationField,
  type VariableConsiderationFieldCode,
  type VariableConsiderationFieldIssue,
  type VariableConsiderationInput,
  type VariableConsiderationMethod,
  type VariableConsiderationNumberField,
  variableConsiderationFieldIssue,
  variableConsiderationFieldIssues,
  variableConsiderationFieldRange,
  variableConsiderationFieldText,
  variableConsiderationFields,
  variableConsiderationMethods,
  variableConsiderationNumberFields,
  variableConsiderationOutcomes,
  variableConsiderationText,
} from "./variable-consideration-fields.ts";

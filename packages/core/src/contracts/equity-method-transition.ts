import {
  type EquityMethodTransitionFigures,
  type EquityMethodTransitionInvalid,
  equityMethodTransitionFigures,
  equityMethodTransitionRuleCodes,
} from "./equity-method-transition-calc.ts";
import {
  type EquityMethodTransitionFieldIssue,
  type EquityMethodTransitionInput,
  equityMethodTransitionFieldIssues,
  equityMethodTransitionUnits,
} from "./equity-method-transition-fields.ts";

// FAMA-86 (D1331): FA-42's cost method to equity method after a partial disposal: the disposal
// gain, the initial cost against the retained share of fair net assets, the retrospective
// adjustment to the carrying amount and this year's investment income. A subpath export of its
// own (D814): the page calculates in the browser and the `equityMethodTransition` interpret scope
// recomputes on the server with the same code. The field rules are -fields.ts, the wire schema
// -schema.ts, the calculation and whole-set rules -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface EquityMethodTransitionFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly EquityMethodTransitionFieldIssue[];
}
export type EquityMethodTransitionResult =
  | EquityMethodTransitionFigures
  | EquityMethodTransitionInvalid
  | EquityMethodTransitionFieldProblems;

/** FA-42's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateEquityMethodTransition(
  input: EquityMethodTransitionInput,
): EquityMethodTransitionResult {
  const issues = equityMethodTransitionFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = equityMethodTransitionUnits(input);
  const codes = equityMethodTransitionRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return equityMethodTransitionFigures(units);
}

export type {
  EquityMethodTransitionFigures,
  EquityMethodTransitionInvalid,
  EquityMethodTransitionRuleCode,
} from "./equity-method-transition-calc.ts";
export {
  type ClaimLanguage,
  type EquityMethodTransitionClaimFigures,
  type EquityMethodTransitionClaimSource,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionTeaching,
} from "./equity-method-transition-claim-text.ts";
export {
  type EquityMethodTransitionClaims,
  type EquityMethodTransitionDisposal,
  type EquityMethodTransitionInitialDifference,
  equityMethodTransitionClaimValues,
} from "./equity-method-transition-claims.ts";
export {
  EQUITY_METHOD_TRANSITION_MAX_TEXT,
  type EquityMethodTransitionField,
  type EquityMethodTransitionFieldCode,
  type EquityMethodTransitionFieldIssue,
  type EquityMethodTransitionInput,
  equityMethodTransitionFieldIssue,
  equityMethodTransitionFieldIssues,
  equityMethodTransitionFieldRange,
  equityMethodTransitionFieldText,
  equityMethodTransitionFieldUnits,
  equityMethodTransitionFields,
  equityMethodTransitionSignedFields,
  equityMethodTransitionText,
} from "./equity-method-transition-fields.ts";

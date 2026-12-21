import {
  type OptionValuationFigures,
  type OptionValuationInvalid,
  optionValuationFigures,
  optionValuationRuleCodes,
} from "./option-valuation-calc.ts";
import {
  type OptionValuationFieldIssue,
  type OptionValuationInput,
  optionValuationFieldIssues,
  optionValuationUnits,
} from "./option-valuation-fields.ts";

// FAMA-78 (D1312): MA-35's option valuation, a one-period binomial tree. A subpath export of its
// own (D814): the page calculates in the browser and the `optionValuation` interpret scope
// recomputes on the server with the same code. The field rules are -fields.ts, the wire schema
// -schema.ts, the calculation and whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface OptionValuationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly OptionValuationFieldIssue[];
}
export type OptionValuationResult =
  | OptionValuationFigures
  | OptionValuationInvalid
  | OptionValuationFieldProblems;

/** MA-35's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateOptionValuation(input: OptionValuationInput): OptionValuationResult {
  const issues = optionValuationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = optionValuationUnits(input);
  const codes = optionValuationRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return optionValuationFigures(units);
}

export {
  type OptionValuationExact,
  type OptionValuationFigures,
  type OptionValuationInvalid,
  type OptionValuationRow,
  type OptionValuationRuleCode,
  optionValuationRows,
  type Quotient,
} from "./option-valuation-calc.ts";
export {
  type ClaimLanguage,
  type OptionValuationClaimFigures,
  type OptionValuationClaimInputs,
  type OptionValuationClaimSource,
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationTeaching,
} from "./option-valuation-claim-text.ts";
export {
  type OptionValuationClaims,
  type OptionValuationMoneyness,
  type OptionValuationTimeValue,
  optionValuationClaimValues,
} from "./option-valuation-claims.ts";
export {
  OPTION_VALUATION_MAX_TEXT,
  type OptionValuationField,
  type OptionValuationFieldCode,
  type OptionValuationFieldIssue,
  type OptionValuationInput,
  optionValuationFieldIssue,
  optionValuationFieldIssues,
  optionValuationFieldRange,
  optionValuationFieldText,
  optionValuationFieldUnits,
  optionValuationFields,
  optionValuationText,
} from "./option-valuation-fields.ts";

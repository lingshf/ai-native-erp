import {
  type ShortTermFinancingFigures,
  type ShortTermFinancingInvalid,
  shortTermFinancingFigures,
  shortTermFinancingRuleCodes,
} from "./short-term-financing-calc.ts";
import {
  type ShortTermFinancingFieldIssue,
  type ShortTermFinancingInput,
  shortTermFinancingFieldIssues,
  shortTermFinancingUnits,
} from "./short-term-financing-fields.ts";

// FAMA-81 (D1319): MA-37's cost of forgoing a cash discount against the effective rate of a
// short-term loan with a compensating balance. A subpath export of its own (D814): the page
// calculates in the browser and the `shortTermFinancing` interpret scope recomputes on the server
// with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the calculation
// and whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface ShortTermFinancingFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ShortTermFinancingFieldIssue[];
}
export type ShortTermFinancingResult =
  | ShortTermFinancingFigures
  | ShortTermFinancingInvalid
  | ShortTermFinancingFieldProblems;

/** MA-37's figures and claim; or the whole-set rule broken; or the field problems. */
export function calculateShortTermFinancing(
  input: ShortTermFinancingInput,
): ShortTermFinancingResult {
  const issues = shortTermFinancingFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = shortTermFinancingUnits(input);
  const codes = shortTermFinancingRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return shortTermFinancingFigures(units);
}

export {
  type ShortTermFinancingFigures,
  type ShortTermFinancingInvalid,
  type ShortTermFinancingRow,
  type ShortTermFinancingRuleCode,
  shortTermFinancingRows,
} from "./short-term-financing-calc.ts";
export {
  type ClaimLanguage,
  type ShortTermFinancingClaimFigures,
  type ShortTermFinancingClaimSource,
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingTeaching,
} from "./short-term-financing-claim-text.ts";
export {
  type ShortTermFinancingChoice,
  type ShortTermFinancingClaims,
  shortTermFinancingClaimValues,
} from "./short-term-financing-claims.ts";
export {
  SHORT_TERM_FINANCING_MAX_TEXT,
  type ShortTermFinancingField,
  type ShortTermFinancingFieldCode,
  type ShortTermFinancingFieldIssue,
  type ShortTermFinancingInput,
  shortTermFinancingFieldIssue,
  shortTermFinancingFieldIssues,
  shortTermFinancingFieldRange,
  shortTermFinancingFieldText,
  shortTermFinancingFieldWhole,
  shortTermFinancingFields,
  shortTermFinancingText,
} from "./short-term-financing-fields.ts";

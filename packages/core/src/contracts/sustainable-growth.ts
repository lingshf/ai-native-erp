import {
  type SustainableGrowthFigures,
  type SustainableGrowthInvalid,
  sustainableGrowthFigures,
  sustainableGrowthRuleCodes,
} from "./sustainable-growth-calc.ts";
import {
  type SustainableGrowthFieldIssue,
  type SustainableGrowthInput,
  sustainableGrowthFieldIssues,
  sustainableGrowthUnits,
} from "./sustainable-growth-fields.ts";

// FAMA-80 (D1316): MA-36's sustainable growth rate on closing equity against planned growth. A
// subpath export of its own (D814): the page calculates in the browser and the
// `sustainableGrowth` interpret scope recomputes on the server with the same code. The field
// rules are -fields.ts, the wire schema -schema.ts, the calculation and whole-set rule -calc.ts
// and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface SustainableGrowthFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SustainableGrowthFieldIssue[];
}
export type SustainableGrowthResult =
  | SustainableGrowthFigures
  | SustainableGrowthInvalid
  | SustainableGrowthFieldProblems;

/** MA-36's figures and claim; or the whole-set rule broken; or the field problems. */
export function calculateSustainableGrowth(input: SustainableGrowthInput): SustainableGrowthResult {
  const issues = sustainableGrowthFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = sustainableGrowthUnits(input);
  const codes = sustainableGrowthRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return sustainableGrowthFigures(units);
}

export {
  type SustainableGrowthFigures,
  type SustainableGrowthInvalid,
  type SustainableGrowthRow,
  type SustainableGrowthRuleCode,
  sustainableGrowthRows,
} from "./sustainable-growth-calc.ts";
export {
  type ClaimLanguage,
  type SustainableGrowthClaimFigures,
  type SustainableGrowthClaimInputs,
  type SustainableGrowthClaimSource,
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthTeaching,
} from "./sustainable-growth-claim-text.ts";
export {
  type SustainableGrowthClaims,
  type SustainableGrowthGap,
  sustainableGrowthClaimValues,
} from "./sustainable-growth-claims.ts";
export {
  SUSTAINABLE_GROWTH_MAX_TEXT,
  type SustainableGrowthField,
  type SustainableGrowthFieldCode,
  type SustainableGrowthFieldIssue,
  type SustainableGrowthInput,
  sustainableGrowthFieldIssue,
  sustainableGrowthFieldIssues,
  sustainableGrowthFieldRange,
  sustainableGrowthFieldText,
  sustainableGrowthFieldUnits,
  sustainableGrowthFields,
  sustainableGrowthText,
} from "./sustainable-growth-fields.ts";

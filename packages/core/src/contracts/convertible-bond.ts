import {
  type ConvertibleBondFinancingFigures,
  type ConvertibleBondFinancingInvalid,
  convertibleBondFigures,
} from "./convertible-bond-calc.ts";
import {
  type ConvertibleBondFieldIssue,
  type ConvertibleBondFinancingInput,
  convertibleBondFieldIssues,
  convertibleBondUnits,
} from "./convertible-bond-fields.ts";

// FAMA-85 (D1327): MA-39's convertible bond financing from the investor's side: the straight-bond,
// conversion and floor values at each year end, what the investor receives at the call year, and
// the investor's rate of return as the pre-tax cost of financing against the straight-bond rate
// and the pre-tax cost of equity. A subpath export of its own (D814): the page calculates in the
// browser and the `convertibleBond` interpret scope recomputes on the server with the same code.
// The field rules are -fields.ts, the wire schema -schema.ts, the calculation and whole-set rules
// -calc.ts and the claim gate -claims.ts. FA-23 owns `ConvertibleBondInput`; this page does not.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface ConvertibleBondFinancingFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ConvertibleBondFieldIssue[];
}
export type ConvertibleBondFinancingResult =
  | ConvertibleBondFinancingFigures
  | ConvertibleBondFinancingInvalid
  | ConvertibleBondFinancingFieldProblems;

/** MA-39's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateConvertibleBondFinancing(
  input: ConvertibleBondFinancingInput,
): ConvertibleBondFinancingResult {
  const issues = convertibleBondFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return convertibleBondFigures(convertibleBondUnits(input));
}

export {
  type ConvertibleBondFinancingFigures,
  type ConvertibleBondFinancingInvalid,
  type ConvertibleBondResultKey,
  type ConvertibleBondRuleCode,
  type ConvertibleBondYearRow,
  convertibleBondResultKeys,
  convertibleBondRuleCodes,
} from "./convertible-bond-calc.ts";
export {
  type ClaimLanguage,
  type ConvertibleBondClaimFigures,
  type ConvertibleBondClaimSource,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondTeaching,
} from "./convertible-bond-claim-text.ts";
export {
  type ConvertibleBondClaims,
  type ConvertibleBondConversion,
  type ConvertibleBondRange,
  convertibleBondClaimValues,
} from "./convertible-bond-claims.ts";
export {
  CONVERTIBLE_BOND_MAX_TEXT,
  type ConvertibleBondField,
  type ConvertibleBondFieldCode,
  type ConvertibleBondFieldIssue,
  type ConvertibleBondFinancingInput,
  convertibleBondAmountFields,
  convertibleBondFieldIssue,
  convertibleBondFieldIssues,
  convertibleBondFieldRange,
  convertibleBondFieldText,
  convertibleBondFieldWhole,
  convertibleBondFields,
  convertibleBondText,
} from "./convertible-bond-fields.ts";

import {
  type SignificantFinancingFigures,
  significantFinancingFigures,
} from "./significant-financing-calc.ts";
import {
  type SignificantFinancingFieldIssue,
  type SignificantFinancingInput,
  significantFinancingFieldIssues,
  significantFinancingUnits,
} from "./significant-financing-fields.ts";

// FAMA-98 (D1364): FA-48's significant financing component in a contract with a customer: the
// transaction price when payment and transfer are years apart, the financing component, and its
// interest year by year by the effective interest method. It only calculates; nothing is posted.
// A subpath export of its own (D814): the page calculates in the browser and the
// `significantFinancing` interpret scope recomputes on the server with the same code. The field
// rules are -fields.ts, the wire schema -schema.ts, the calculation -calc.ts and the claim gate
// -claims.ts. There is no whole-set rule: four valid fields always calculate.

/** Some field is empty, malformed or out of range. */
export interface SignificantFinancingFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SignificantFinancingFieldIssue[];
}
export type SignificantFinancingResult =
  | SignificantFinancingFigures
  | SignificantFinancingFieldProblems;

/** FA-48's figures and claims, or the field problems. */
export function calculateSignificantFinancing(
  input: SignificantFinancingInput,
): SignificantFinancingResult {
  const issues = significantFinancingFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return significantFinancingFigures(significantFinancingUnits(input));
}

export {
  SIGNIFICANT_FINANCING_EXPEDIENT_YEARS,
  type SignificantFinancingFigures,
  type SignificantFinancingYear,
} from "./significant-financing-calc.ts";
export {
  type ClaimLanguage,
  type SignificantFinancingClaimFigures,
  type SignificantFinancingClaimSource,
  significantFinancingClaimFigures,
  significantFinancingClaimSentences,
  significantFinancingClaimSource,
  significantFinancingClaimText,
  significantFinancingCloseText,
  significantFinancingFactsText,
  significantFinancingMethodText,
  significantFinancingTeaching,
} from "./significant-financing-claim-text.ts";
export {
  type SignificantFinancingClaims,
  type SignificantFinancingExpedient,
  type SignificantFinancingPrice,
  significantFinancingClaimValues,
} from "./significant-financing-claims.ts";
export {
  SIGNIFICANT_FINANCING_DEFAULT_TIMING,
  SIGNIFICANT_FINANCING_MAX_TEXT,
  type SignificantFinancingField,
  type SignificantFinancingFieldCode,
  type SignificantFinancingFieldIssue,
  type SignificantFinancingInput,
  type SignificantFinancingNumberField,
  type SignificantFinancingTiming,
  significantFinancingFieldIssue,
  significantFinancingFieldIssues,
  significantFinancingFieldRange,
  significantFinancingFieldText,
  significantFinancingFieldWhole,
  significantFinancingFields,
  significantFinancingNumberFields,
  significantFinancingText,
  significantFinancingTimings,
} from "./significant-financing-fields.ts";

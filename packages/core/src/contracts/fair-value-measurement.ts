import {
  type FairValueMeasurementFigures,
  type FairValueMeasurementInvalid,
  fairValueMeasurementFigures,
  fairValueMeasurementRuleCodes,
} from "./fair-value-measurement-calc.ts";
import {
  type FairValueMeasurementFieldIssue,
  type FairValueMeasurementInput,
  fairValueMeasurementFieldIssues,
  fairValueMeasurementUnits,
} from "./fair-value-measurement-fields.ts";

// FAMA-82 (D1321): FA-40's fair value of an asset that can be sold in two markets, measured in
// the principal market or, without one, the most advantageous market. A subpath export of its own
// (D814): the page calculates in the browser and the `fairValueMeasurement` interpret scope
// recomputes on the server with the same code. The field rules are -fields.ts, the wire schema
// -schema.ts, the calculation and whole-set rules -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface FairValueMeasurementFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FairValueMeasurementFieldIssue[];
}
export type FairValueMeasurementResult =
  | FairValueMeasurementFigures
  | FairValueMeasurementInvalid
  | FairValueMeasurementFieldProblems;

/** FA-40's figures and claim; or the first whole-set rule broken; or the field problems. */
export function calculateFairValueMeasurement(
  input: FairValueMeasurementInput,
): FairValueMeasurementResult {
  const issues = fairValueMeasurementFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = fairValueMeasurementUnits(input);
  const codes = fairValueMeasurementRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return fairValueMeasurementFigures(units);
}

export type {
  FairValueMeasurementFigures,
  FairValueMeasurementInvalid,
  FairValueMeasurementRuleCode,
} from "./fair-value-measurement-calc.ts";
export {
  type ClaimLanguage,
  type FairValueMeasurementClaimFigures,
  type FairValueMeasurementClaimSource,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementTeaching,
} from "./fair-value-measurement-claim-text.ts";
export {
  type FairValueMeasurementBasis,
  type FairValueMeasurementClaims,
  fairValueMeasurementClaimValues,
} from "./fair-value-measurement-claims.ts";
export {
  FAIR_VALUE_MEASUREMENT_MAX_TEXT,
  type FairValueMeasurementAmountField,
  type FairValueMeasurementField,
  type FairValueMeasurementFieldCode,
  type FairValueMeasurementFieldIssue,
  type FairValueMeasurementInput,
  type FairValueMeasurementMarket,
  type FairValueMeasurementPrincipalMarket,
  fairValueMeasurementAmountFields,
  fairValueMeasurementFieldCents,
  fairValueMeasurementFieldIssue,
  fairValueMeasurementFieldIssues,
  fairValueMeasurementFieldRange,
  fairValueMeasurementFieldText,
  fairValueMeasurementFields,
  fairValueMeasurementMarkets,
  fairValueMeasurementOtherMarket,
  fairValueMeasurementPrincipalMarkets,
  fairValueMeasurementText,
} from "./fair-value-measurement-fields.ts";

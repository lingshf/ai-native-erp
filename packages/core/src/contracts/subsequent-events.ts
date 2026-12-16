import { type SubsequentEventsFigures, subsequentEventsFigures } from "./subsequent-events-calc.ts";
import {
  type SubsequentEventsFieldIssue,
  type SubsequentEventsInput,
  subsequentEventsFieldIssues,
  subsequentEventsUnits,
} from "./subsequent-events-fields.ts";

// FAMA-66 (D1261): FA-34's adjusting event after the reporting period (CAS 29). A subpath export
// of its own (D814): the page calculates in the browser and the `subsequentEvents` interpret
// scope recomputes on the server with the same code. The field rules are -fields.ts, the wire
// schema -schema.ts, the calculation -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range. */
export interface SubsequentEventsFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SubsequentEventsFieldIssue[];
}
export type SubsequentEventsResult = SubsequentEventsFigures | SubsequentEventsFieldProblems;

/** FA-34's figures and claims, or the field problems; there is no whole-set rule. */
export function calculateSubsequentEvents(input: SubsequentEventsInput): SubsequentEventsResult {
  const issues = subsequentEventsFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return subsequentEventsFigures(subsequentEventsUnits(input));
}

export type { SubsequentEventsFigures } from "./subsequent-events-calc.ts";
export {
  type ClaimLanguage,
  type SubsequentEventsClaimFigures,
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
  subsequentEventsTeaching,
} from "./subsequent-events-claim-text.ts";
export {
  type SubsequentEventsClaims,
  type SubsequentEventsClassification,
  type SubsequentEventsEffect,
  subsequentEventsClaimValues,
} from "./subsequent-events-claims.ts";
export {
  SUBSEQUENT_EVENTS_MAX_TEXT,
  type SubsequentEventsCondition,
  type SubsequentEventsField,
  type SubsequentEventsFieldCode,
  type SubsequentEventsFieldIssue,
  type SubsequentEventsInput,
  subsequentEventsConditions,
  subsequentEventsFieldIssue,
  subsequentEventsFieldIssues,
  subsequentEventsFields,
  subsequentEventsFieldText,
  subsequentEventsFieldUnits,
  subsequentEventsText,
} from "./subsequent-events-fields.ts";

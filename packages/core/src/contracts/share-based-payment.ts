import {
  type ShareBasedPaymentFigures,
  shareBasedPaymentFigures,
} from "./share-based-payment-calc.ts";
import {
  type ShareBasedPaymentInput,
  type ShareBasedPaymentIssue,
  shareBasedPaymentFieldIssues,
  shareBasedPaymentUnits,
} from "./share-based-payment-fields.ts";

// FAMA-58 (D1217): FA-29's equity-settled share options (CAS 11). A subpath export of its own
// (D814): the page calculates in the browser and the `shareBasedPayment` interpret scope
// recomputes on the server with the same code. The field rules are share-based-payment-fields.ts,
// the wire schema -schema.ts, the exact calculation -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed, out of range or breaks a cross-field rule; nothing is shown. */
export interface ShareBasedPaymentFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ShareBasedPaymentIssue[];
}
export type ShareBasedPaymentResult = ShareBasedPaymentFigures | ShareBasedPaymentFieldProblems;

/** FA-29's figures and claims, or the field problems. */
export function calculateShareBasedPayment(input: ShareBasedPaymentInput): ShareBasedPaymentResult {
  const issues = shareBasedPaymentFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return shareBasedPaymentFigures(shareBasedPaymentUnits(input));
}

export { hundredths } from "./job-costing-field-rule.ts";
export type {
  ShareBasedPaymentExercise,
  ShareBasedPaymentFigures,
  ShareBasedPaymentYear,
} from "./share-based-payment-calc.ts";
export {
  type ClaimLanguage,
  type ShareBasedPaymentClaimFigures,
  type ShareBasedPaymentReversal,
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentPrinciple,
} from "./share-based-payment-claim-text.ts";
export {
  type ShareBasedPaymentClaims,
  shareBasedPaymentClaimValues,
} from "./share-based-payment-claims.ts";
export {
  MAX_VESTING_YEARS,
  SHARE_BASED_PAYMENT_MAX_TEXT,
  type ShareBasedPaymentFieldCode,
  type ShareBasedPaymentInput,
  type ShareBasedPaymentIssue,
  type ShareBasedPaymentIssuePath,
  type ShareBasedPaymentScalarField,
  type ShareBasedPaymentUnits,
  type ShareBasedPaymentYearField,
  shareBasedPaymentFieldIssues,
  shareBasedPaymentText,
  shareBasedPaymentUnits,
  shareBasedPaymentYears,
} from "./share-based-payment-fields.ts";

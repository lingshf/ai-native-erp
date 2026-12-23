import {
  type CustomerLoyaltyPointsFigures,
  type CustomerLoyaltyPointsInvalid,
  customerLoyaltyPointsFigures,
  customerLoyaltyPointsRuleCodes,
} from "./customer-loyalty-points-calc.ts";
import {
  type CustomerLoyaltyPointsFieldIssue,
  type CustomerLoyaltyPointsInput,
  customerLoyaltyPointsFieldIssues,
  customerLoyaltyPointsUnits,
} from "./customer-loyalty-points-fields.ts";

// FAMA-92 (D1347): FA-45's allocation of the transaction price to customer loyalty points: the
// points' stand-alone price, the relative stand-alone allocation between the goods and the
// points, and the points revenue and contract liability at period end. It only calculates;
// nothing is posted. A subpath export of its own (D814): the page calculates in the browser and
// the `customerLoyaltyPoints` interpret scope recomputes on the server with the same code. The
// field rules are -fields.ts, the wire schema -schema.ts, the calculation and whole-set rules
// -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface CustomerLoyaltyPointsFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly CustomerLoyaltyPointsFieldIssue[];
}
export type CustomerLoyaltyPointsResult =
  | CustomerLoyaltyPointsFigures
  | CustomerLoyaltyPointsInvalid
  | CustomerLoyaltyPointsFieldProblems;

/** FA-45's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateCustomerLoyaltyPoints(
  input: CustomerLoyaltyPointsInput,
): CustomerLoyaltyPointsResult {
  const issues = customerLoyaltyPointsFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = customerLoyaltyPointsUnits(input);
  const codes = customerLoyaltyPointsRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return customerLoyaltyPointsFigures(units);
}

export type {
  CustomerLoyaltyPointsFigures,
  CustomerLoyaltyPointsInvalid,
  CustomerLoyaltyPointsRatios,
  CustomerLoyaltyPointsRuleCode,
} from "./customer-loyalty-points-calc.ts";
export {
  type ClaimLanguage,
  type CustomerLoyaltyPointsClaimFigures,
  type CustomerLoyaltyPointsClaimSource,
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
  customerLoyaltyPointsFactsText,
  customerLoyaltyPointsMethodText,
  customerLoyaltyPointsTeaching,
} from "./customer-loyalty-points-claim-text.ts";
export {
  type CustomerLoyaltyPointsAllocation,
  type CustomerLoyaltyPointsClaims,
  type CustomerLoyaltyPointsRedemption,
  customerLoyaltyPointsClaimValues,
} from "./customer-loyalty-points-claims.ts";
export {
  CUSTOMER_LOYALTY_POINTS_MAX_TEXT,
  CUSTOMER_LOYALTY_POINTS_PERCENT,
  type CustomerLoyaltyPointsField,
  type CustomerLoyaltyPointsFieldCode,
  type CustomerLoyaltyPointsFieldIssue,
  type CustomerLoyaltyPointsInput,
  customerLoyaltyPointsFieldGroups,
  customerLoyaltyPointsFieldIssue,
  customerLoyaltyPointsFieldIssues,
  customerLoyaltyPointsFieldRange,
  customerLoyaltyPointsFieldText,
  customerLoyaltyPointsFieldWhole,
  customerLoyaltyPointsFields,
  customerLoyaltyPointsText,
} from "./customer-loyalty-points-fields.ts";

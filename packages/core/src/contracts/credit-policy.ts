import { type CreditPolicyFigures, creditPolicyFigures } from "./credit-policy-calc.ts";
import {
  type CreditPolicyInput,
  type CreditPolicyIssue,
  creditPolicyFieldIssues,
  creditPolicyUnits,
} from "./credit-policy-fields.ts";

// FAMA-60 (D1232): MA-25's credit policy decision. A subpath export of its own (D814): the page
// calculates in the browser and the `creditPolicy` interpret scope recomputes on the server with
// the same code. The field rules are credit-policy-fields.ts, the wire schema -schema.ts, the
// exact calculation -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed, out of range or breaks the cross-field rule; nothing is shown. */
export interface CreditPolicyFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly CreditPolicyIssue[];
}
export type CreditPolicyResult = CreditPolicyFigures | CreditPolicyFieldProblems;

/** MA-25's figures and claim, or the field problems. */
export function calculateCreditPolicy(input: CreditPolicyInput): CreditPolicyResult {
  const issues = creditPolicyFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return creditPolicyFigures(creditPolicyUnits(input));
}

export { hundredths } from "./job-costing-field-rule.ts";
export {
  type CreditPolicyColumn,
  type CreditPolicyFigures,
  type CreditPolicyItem,
  creditPolicyItems,
} from "./credit-policy-calc.ts";
export {
  type ClaimLanguage,
  type CreditPolicyClaimFigures,
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyPrinciple,
} from "./credit-policy-claim-text.ts";
export { type CreditPolicyClaims, creditPolicyClaimValues } from "./credit-policy-claims.ts";
export {
  CREDIT_POLICY_MAX_TEXT,
  type CreditPolicyFieldCode,
  type CreditPolicyInput,
  type CreditPolicyIssue,
  type CreditPolicyPath,
  type CreditPolicyPlan,
  type CreditPolicyPlanField,
  type CreditPolicyPlanInput,
  type CreditPolicySharedField,
  creditPolicyFieldIssues,
  creditPolicyPlanFields,
  creditPolicyPlans,
  creditPolicySharedFields,
  creditPolicyText,
} from "./credit-policy-fields.ts";

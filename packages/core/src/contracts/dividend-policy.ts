import { type DividendPolicyFigures, dividendPolicyFigures } from "./dividend-policy-calc.ts";
import {
  type DividendPolicyFieldIssue,
  type DividendPolicyInput,
  dividendPolicyFieldIssues,
  dividendPolicyUnits,
} from "./dividend-policy-fields.ts";

// FAMA-68 (D1265): MA-28's residual and fixed payout dividend policies. A subpath export of its
// own (D814): the page calculates in the browser and the `dividendPolicy` interpret scope
// recomputes on the server with the same code. The field rules are -fields.ts, the wire schema
// -schema.ts, the calculation -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range. */
export interface DividendPolicyFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly DividendPolicyFieldIssue[];
}
export type DividendPolicyResult = DividendPolicyFigures | DividendPolicyFieldProblems;

/** MA-28's figures and claims, or the field problems; there is no whole-set rule. */
export function calculateDividendPolicy(input: DividendPolicyInput): DividendPolicyResult {
  const issues = dividendPolicyFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return dividendPolicyFigures(dividendPolicyUnits(input));
}

export type { DividendPolicyFigures } from "./dividend-policy-calc.ts";
export {
  type ClaimLanguage,
  type DividendPolicyClaimFigures,
  type DividendPolicyClaimSource,
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyTeaching,
} from "./dividend-policy-claim-text.ts";
export {
  type DividendPolicyClaims,
  type DividendPolicyComparison,
  type DividendPolicyResidual,
  dividendPolicyClaimValues,
} from "./dividend-policy-claims.ts";
export {
  DIVIDEND_POLICY_MAX_TEXT,
  type DividendPolicyField,
  type DividendPolicyFieldCode,
  type DividendPolicyFieldIssue,
  type DividendPolicyInput,
  dividendPolicyFieldIssue,
  dividendPolicyFieldIssues,
  dividendPolicyFields,
  dividendPolicyFieldText,
  dividendPolicyFieldUnits,
  dividendPolicyText,
} from "./dividend-policy-fields.ts";

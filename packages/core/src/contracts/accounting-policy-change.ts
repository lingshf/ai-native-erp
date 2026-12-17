import {
  type AccountingPolicyChangeFigures,
  accountingPolicyChangeFigures,
} from "./accounting-policy-change-calc.ts";
import {
  type AccountingPolicyChangeFieldIssue,
  type AccountingPolicyChangeInput,
  accountingPolicyChangeFieldIssues,
  accountingPolicyChangeUnits,
} from "./accounting-policy-change-fields.ts";

// FAMA-69 (D1271): FA-36's accounting policy change (CAS 28): retrospective application when
// the cumulative effect is practicably determinable, prospective application otherwise. A
// subpath export of its own (D814): the page calculates in the browser and the
// `accountingPolicyChange` interpret scope recomputes on the server with the same code. The
// field rules are -fields.ts, the wire schema -schema.ts, the calculation -calc.ts and the claim
// gate -claims.ts.

/** Some field is empty, malformed or out of range. */
export interface AccountingPolicyChangeFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly AccountingPolicyChangeFieldIssue[];
}
export type AccountingPolicyChangeResult =
  | AccountingPolicyChangeFigures
  | AccountingPolicyChangeFieldProblems;

/** FA-36's figures and claims, or the field problems; there is no whole-set rule. */
export function calculateAccountingPolicyChange(
  input: AccountingPolicyChangeInput,
): AccountingPolicyChangeResult {
  const issues = accountingPolicyChangeFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return accountingPolicyChangeFigures(accountingPolicyChangeUnits(input));
}

export type { AccountingPolicyChangeFigures } from "./accounting-policy-change-calc.ts";
export {
  type AccountingPolicyChangeClaimFigures,
  type AccountingPolicyChangeQuoted,
  type ClaimLanguage,
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeTeaching,
} from "./accounting-policy-change-claim-text.ts";
export {
  type AccountingPolicyChangeClaims,
  type AccountingPolicyChangeCumulative,
  type AccountingPolicyChangeCurrent,
  type AccountingPolicyChangeMethod,
  accountingPolicyChangeClaimValues,
} from "./accounting-policy-change-claims.ts";
export {
  ACCOUNTING_POLICY_CHANGE_MAX_TEXT,
  type AccountingPolicyChangeField,
  type AccountingPolicyChangeFieldCode,
  type AccountingPolicyChangeFieldIssue,
  type AccountingPolicyChangeInput,
  type AccountingPolicyChangePracticability,
  accountingPolicyChangeFieldIssue,
  accountingPolicyChangeFieldIssues,
  accountingPolicyChangeFields,
  accountingPolicyChangeFieldText,
  accountingPolicyChangeFieldUnits,
  accountingPolicyChangePracticabilities,
  accountingPolicyChangeText,
} from "./accounting-policy-change-fields.ts";

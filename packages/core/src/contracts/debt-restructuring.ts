import {
  type DebtRestructuringFigures,
  debtRestructuringFigures,
} from "./debt-restructuring-calc.ts";
import {
  type DebtRestructuringInput,
  type DebtRestructuringIssue,
  debtRestructuringFieldIssues,
  debtRestructuringUnits,
} from "./debt-restructuring-fields.ts";

// FAMA-59 (D1225): FA-30's debt restructuring (CAS 12, 2019). A subpath export of its own (D814):
// the page calculates in the browser and the `debtRestructuring` interpret scope recomputes on the
// server with the same code. The field rules are debt-restructuring-fields.ts, the wire schema
// -schema.ts, the exact calculation -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed, out of range or breaks a cross-field rule; nothing is shown. */
export interface DebtRestructuringFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly DebtRestructuringIssue[];
}
export type DebtRestructuringResult = DebtRestructuringFigures | DebtRestructuringFieldProblems;

/** FA-30's figures, entries and claims, or the field problems. */
export function calculateDebtRestructuring(input: DebtRestructuringInput): DebtRestructuringResult {
  const issues = debtRestructuringFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return debtRestructuringFigures(debtRestructuringUnits(input));
}

export { hundredths } from "./job-costing-field-rule.ts";
export type {
  DebtRestructuringAccount,
  DebtRestructuringCreditor,
  DebtRestructuringDebtor,
  DebtRestructuringEntryLine,
  DebtRestructuringFigures,
} from "./debt-restructuring-calc.ts";
export {
  type ClaimLanguage,
  type DebtRestructuringClaimFigures,
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringPrinciple,
} from "./debt-restructuring-claim-text.ts";
export {
  type DebtRestructuringClaims,
  type DebtRestructuringOutcome,
  debtRestructuringClaimValues,
} from "./debt-restructuring-claims.ts";
export {
  DEBT_RESTRUCTURING_MAX_TEXT,
  type DebtRestructuringAssetInput,
  type DebtRestructuringClaimInput,
  type DebtRestructuringEquityInput,
  type DebtRestructuringField,
  type DebtRestructuringFieldCode,
  type DebtRestructuringInput,
  type DebtRestructuringIssue,
  type DebtRestructuringMethod,
  type DebtRestructuringUnits,
  debtRestructuringFieldIssues,
  debtRestructuringFields,
  debtRestructuringMethods,
  debtRestructuringText,
  debtRestructuringUnits,
} from "./debt-restructuring-fields.ts";

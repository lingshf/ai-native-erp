import {
  type FinancialLeverageFigures,
  type FinancialLeverageInvalid,
  financialLeverageFigures,
  financialLeverageRuleCodes,
} from "./financial-leverage-calc.ts";
import {
  type FinancialLeverageFieldIssue,
  type FinancialLeverageInput,
  financialLeverageFieldIssues,
  financialLeverageUnits,
} from "./financial-leverage-fields.ts";

// FAMA-65 (D1258): MA-27's financial leverage, total leverage and EPS indifference point. A
// subpath export of its own (D814): the page calculates in the browser and the
// `financialLeverage` interpret scope recomputes on the server with the same code. The field
// rules are financial-leverage-fields.ts, the wire schema -schema.ts, the exact calculation and
// whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface FinancialLeverageFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FinancialLeverageFieldIssue[];
}
export type FinancialLeverageResult =
  | FinancialLeverageFigures
  | FinancialLeverageInvalid
  | FinancialLeverageFieldProblems;

/** MA-27's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateFinancialLeverage(input: FinancialLeverageInput): FinancialLeverageResult {
  const issues = financialLeverageFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = financialLeverageUnits(input);
  const codes = financialLeverageRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return financialLeverageFigures(units);
}

export type {
  FinancialLeverageFigures,
  FinancialLeverageInvalid,
  FinancialLeveragePlan,
  FinancialLeverageRuleCode,
} from "./financial-leverage-calc.ts";
export {
  type ClaimLanguage,
  type FinancialLeverageClaimFigures,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
  financialLeveragePrinciple,
} from "./financial-leverage-claim-text.ts";
export {
  type FinancialLeverageChoice,
  type FinancialLeverageClaims,
  type FinancialLeverageDefined,
  type FinancialLeverageShownTie,
  financialLeverageClaimValues,
} from "./financial-leverage-claims.ts";
export {
  FINANCIAL_LEVERAGE_MAX_TEXT,
  type FinancialLeverageField,
  type FinancialLeverageFieldCode,
  type FinancialLeverageFieldIssue,
  type FinancialLeverageInput,
  financialLeverageFieldIssue,
  financialLeverageFieldIssues,
  financialLeverageFieldUnits,
  financialLeverageFields,
  financialLeverageText,
} from "./financial-leverage-fields.ts";

import {
  type StockValuationFigures,
  type StockValuationInvalid,
  stockValuationFigures,
  stockValuationRuleCodes,
} from "./stock-valuation-calc.ts";
import {
  type StockValuationFieldIssue,
  type StockValuationInput,
  stockValuationFieldIssues,
  stockValuationUnits,
} from "./stock-valuation-fields.ts";

// FAMA-72 (D1290): MA-31's share valuation under zero or constant dividend growth. A subpath
// export of its own (D814): the page calculates in the browser and the `stockValuation`
// interpret scope recomputes on the server with the same code. The field rules are -fields.ts,
// the wire schema -schema.ts, the calculation and whole-set rule -calc.ts and the claim gate
// -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface StockValuationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly StockValuationFieldIssue[];
}
export type StockValuationResult =
  | StockValuationFigures
  | StockValuationInvalid
  | StockValuationFieldProblems;

/** MA-31's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateStockValuation(input: StockValuationInput): StockValuationResult {
  const issues = stockValuationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = stockValuationUnits(input);
  const codes = stockValuationRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return stockValuationFigures(units);
}

export type {
  StockValuationCents,
  StockValuationFigures,
  StockValuationInvalid,
  StockValuationRuleCode,
} from "./stock-valuation-calc.ts";
export {
  type ClaimLanguage,
  type StockValuationClaimFigures,
  type StockValuationClaimInputs,
  type StockValuationClaimSource,
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationTeaching,
} from "./stock-valuation-claim-text.ts";
export {
  type StockValuationClaims,
  type StockValuationDecision,
  type StockValuationGrowth,
  stockValuationClaimValues,
} from "./stock-valuation-claims.ts";
export {
  STOCK_VALUATION_MAX_TEXT,
  type StockValuationField,
  type StockValuationFieldCode,
  type StockValuationFieldIssue,
  type StockValuationInput,
  stockValuationFieldIssue,
  stockValuationFieldIssues,
  stockValuationFieldRange,
  stockValuationFields,
  stockValuationFieldText,
  stockValuationFieldUnits,
  stockValuationText,
} from "./stock-valuation-fields.ts";

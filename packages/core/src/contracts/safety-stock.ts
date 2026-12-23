import {
  type SafetyStockFigures,
  type SafetyStockInvalid,
  safetyStockFigures,
} from "./safety-stock-calc.ts";
import {
  type SafetyStockFieldIssue,
  type SafetyStockInput,
  safetyStockFieldIssues,
  safetyStockUnits,
} from "./safety-stock-fields.ts";

// FAMA-93 (D1348): MA-43's safety stock: from the orders per year, the stockout and carrying
// costs per unit and a five-level lead-time demand distribution, each candidate reorder point's
// safety stock, expected shortage per order, annual stockout and carrying costs and their total,
// and the lowest-cost option. A subpath export of its own (D814): the page calculates in the
// browser and the `safetyStock` interpret scope recomputes on the server with the same code. The
// field rules are -fields.ts, the wire schema -schema.ts, the rules and shown figures -calc.ts,
// the claims -claims.ts and the sentences -claim-text.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface SafetyStockFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SafetyStockFieldIssue[];
}
export type SafetyStockResult = SafetyStockFigures | SafetyStockInvalid | SafetyStockFieldProblems;

/** MA-43's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateSafetyStock(input: SafetyStockInput): SafetyStockResult {
  const issues = safetyStockFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return safetyStockFigures(safetyStockUnits(input));
}

export {
  type SafetyStockFigures,
  type SafetyStockInvalid,
  type SafetyStockOptionFigures,
  type SafetyStockRuleCode,
  safetyStockRuleCodes,
} from "./safety-stock-calc.ts";
export {
  type ClaimLanguage,
  type SafetyStockClaimFigures,
  type SafetyStockClaimSource,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockFactsText,
  safetyStockMethodText,
  safetyStockTeaching,
} from "./safety-stock-claim-text.ts";
export {
  type SafetyStockClaims,
  type SafetyStockLevel,
  type SafetyStockStockout,
  safetyStockClaimValues,
} from "./safety-stock-claims.ts";
export {
  SAFETY_STOCK_MAX_TEXT,
  type SafetyStockDemandField,
  type SafetyStockField,
  type SafetyStockFieldCode,
  type SafetyStockFieldIssue,
  type SafetyStockInput,
  type SafetyStockProbabilityField,
  safetyStockCostFields,
  safetyStockFieldIssue,
  safetyStockFieldIssues,
  safetyStockFieldRange,
  safetyStockFieldText,
  safetyStockFieldWhole,
  safetyStockFields,
  safetyStockLevels,
  safetyStockText,
} from "./safety-stock-fields.ts";

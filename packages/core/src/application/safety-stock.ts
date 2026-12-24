// FAMA-93 (D1348): the server side of MA-43 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `safetyStockClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/safety-stock.ts) and the demo answer (infra demo-ai-safety-stock.ts) only
// read it, with the words of -claim-text.ts.
import type {
  SafetyStockClaims,
  SafetyStockFigures,
  SafetyStockOptionFigures,
} from "@erp/core/contracts/safety-stock";

export {
  type SafetyStockClaimFigures,
  type SafetyStockClaims,
  type SafetyStockFigures,
  type SafetyStockInput,
  type SafetyStockInvalid,
  type SafetyStockOptionFigures,
  type SafetyStockResult,
  calculateSafetyStock,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockClaimValues,
  safetyStockFactsText,
  safetyStockFieldIssues,
  safetyStockFields,
  safetyStockMethodText,
  safetyStockTeaching,
} from "@erp/core/contracts/safety-stock";
export { safetyStockInputSchema } from "@erp/core/contracts/safety-stock-schema";

/**
 * The whitelist (D1348): exactly four keys. The mean, every option's six shown values, the
 * lowest-cost option and the claims; the thirteen inputs are only in `input`, and a tie only on
 * the page.
 */
export interface SafetyStockContextResult {
  readonly meanDemand: string;
  readonly options: readonly SafetyStockOptionFigures[];
  readonly lowest: SafetyStockOptionFigures;
  readonly claims: SafetyStockClaims;
}

const optionFigures = (option: SafetyStockOptionFigures): SafetyStockOptionFigures => ({
  safetyStock: option.safetyStock,
  reorderPoint: option.reorderPoint,
  expectedShortage: option.expectedShortage,
  stockoutCost: option.stockoutCost,
  carryingCost: option.carryingCost,
  totalCost: option.totalCost,
});

/** The figures the model may see, in the whitelist's order. */
export function safetyStockContextResult(figures: SafetyStockFigures): SafetyStockContextResult {
  const { claims } = figures;
  return {
    meanDemand: figures.meanDemand,
    options: figures.options.map(optionFigures),
    lowest: optionFigures(figures.lowest),
    claims: { safetyStock: claims.safetyStock, stockout: claims.stockout },
  };
}

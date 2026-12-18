// FAMA-72 (D1290): the server side of MA-31 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `stockValuationClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/stock-valuation.ts) and the demo answer (infra demo-ai-stock-valuation.ts)
// only read it, with the words of -claim-text.ts.
import type {
  StockValuationClaims,
  StockValuationFigures,
} from "@erp/core/contracts/stock-valuation";

export {
  calculateStockValuation,
  type StockValuationClaims,
  type StockValuationFigures,
  type StockValuationInput,
  type StockValuationInvalid,
  type StockValuationResult,
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationClaimValues,
  stockValuationFieldIssues,
  stockValuationFieldText,
  stockValuationTeaching,
} from "@erp/core/contracts/stock-valuation";
export { stockValuationInputSchema } from "@erp/core/contracts/stock-valuation-schema";

/** The whitelist (D1290): exactly four keys, the claims exactly two; no status. */
export interface StockValuationContextResult {
  readonly nextDividend: string;
  readonly shareValue: string;
  readonly valueLessPrice: string;
  readonly claims: StockValuationClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function stockValuationContextResult(
  figures: StockValuationFigures,
): StockValuationContextResult {
  const { claims } = figures;
  return {
    nextDividend: figures.nextDividend,
    shareValue: figures.shareValue,
    valueLessPrice: figures.valueLessPrice,
    claims: { growth: claims.growth, decision: claims.decision },
  };
}

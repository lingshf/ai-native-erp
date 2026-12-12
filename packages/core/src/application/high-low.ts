// FAMA-51 (D1166): the server side of MA-21 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `highLowClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/high-low.ts) and the demo answer (infra demo-ai-high-low.ts) only read it,
// with the words of high-low-claim-text.ts.
import type { HighLowFigures } from "@erp/core/contracts/high-low";

export {
  type HighLowClaims,
  type HighLowFigures,
  type HighLowInput,
  type HighLowResult,
  type HighLowRow,
  calculateHighLow,
  highLowClaimText,
  highLowClaimValues,
  highLowFieldIssues,
} from "@erp/core/contracts/high-low";
export { highLowInputSchema } from "@erp/core/contracts/high-low-schema";

/** The whitelist (D1166 ④): every figure but the page's `status`. */
export type HighLowContextResult = Omit<HighLowFigures, "status">;

/** The figures the model may see, in the whitelist's order. */
export function highLowContextResult(figures: HighLowFigures): HighLowContextResult {
  return {
    high: figures.high,
    low: figures.low,
    variableRate: figures.variableRate,
    fixedCost: figures.fixedCost,
    forecastCost: figures.forecastCost,
    claims: figures.claims,
  };
}

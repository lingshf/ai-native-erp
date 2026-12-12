// FAMA-53 (D1174): the server side of MA-22 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `salesMixClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/sales-mix.ts) and the demo answer (infra demo-ai-sales-mix.ts) only read it,
// with the words of sales-mix-claim-text.ts.
import type { SalesMixFigures } from "@erp/core/contracts/sales-mix";

export {
  type SalesMixClaims,
  type SalesMixFigures,
  type SalesMixInput,
  type SalesMixProduct,
  type SalesMixResult,
  type SalesMixVolume,
  calculateSalesMix,
  salesMixClaimFigures,
  salesMixClaimText,
  salesMixClaimValues,
  salesMixFieldIssues,
} from "@erp/core/contracts/sales-mix";
export { salesMixInputSchema } from "@erp/core/contracts/sales-mix-schema";

/** The whitelist (D1174 ④): every figure but the page's `status`. */
export type SalesMixContextResult = Omit<SalesMixFigures, "status">;

/** The figures the model may see, in the whitelist's order. */
export function salesMixContextResult(figures: SalesMixFigures): SalesMixContextResult {
  return {
    margins: figures.margins,
    compositeMargin: figures.compositeMargin,
    compositePrice: figures.compositePrice,
    ratio: figures.ratio,
    breakEven: figures.breakEven,
    target: figures.target,
    claims: figures.claims,
  };
}

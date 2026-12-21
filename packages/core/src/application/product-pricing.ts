// FAMA-76 (D1310): the server side of MA-33 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `productPricingClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/product-pricing.ts) and the demo answer (infra demo-ai-product-pricing.ts)
// only read it, with the words of -claim-text.ts.
import type {
  ProductPricingClaims,
  ProductPricingFigures,
} from "@erp/core/contracts/product-pricing";

export {
  calculateProductPricing,
  type ProductPricingClaims,
  type ProductPricingFieldProblems,
  type ProductPricingFigures,
  type ProductPricingInput,
  type ProductPricingResult,
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingClaimValues,
  productPricingFieldIssues,
  productPricingFieldText,
  productPricingTeaching,
} from "@erp/core/contracts/product-pricing";
export { productPricingInputSchema } from "@erp/core/contracts/product-pricing-schema";

/** The whitelist (D1310): exactly nine keys, the claims exactly two; no status. */
export interface ProductPricingContextResult {
  readonly unitVariableCost: string;
  readonly unitFixedOverhead: string;
  readonly unitManufacturingCost: string;
  readonly fullCostPlusPrice: string;
  readonly variableCostPlusPrice: string;
  readonly unitTargetProfit: string;
  readonly targetCost: string;
  readonly costGap: string;
  readonly claims: ProductPricingClaims;
}

/** The figures the model may see, in the whitelist's order; the nine inputs stay in `input`. */
export function productPricingContextResult(
  figures: ProductPricingFigures,
): ProductPricingContextResult {
  const { claims } = figures;
  return {
    unitVariableCost: figures.unitVariableCost,
    unitFixedOverhead: figures.unitFixedOverhead,
    unitManufacturingCost: figures.unitManufacturingCost,
    fullCostPlusPrice: figures.fullCostPlusPrice,
    variableCostPlusPrice: figures.variableCostPlusPrice,
    unitTargetProfit: figures.unitTargetProfit,
    targetCost: figures.targetCost,
    costGap: figures.costGap,
    claims: { gap: claims.gap, fullPrice: claims.fullPrice },
  };
}

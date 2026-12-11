// FAMA-49 (D1142): the server side of MA-20 uses the browser's calculation unchanged. Its claims are
// decided in the contracts layer (`economicOrderQuantityClaims`, S61 rule 27) so the page can use
// the same gate; the Copilot instruction and the demo answer recompute the facts from the input.
import {
  calculateEconomicOrderQuantity,
  type EconomicOrderQuantityFigures,
  type EconomicOrderQuantityInput,
} from "@erp/core/contracts/economic-order-quantity";
import {
  type EconomicOrderQuantityClaims,
  economicOrderQuantityClaims,
} from "@erp/core/contracts/economic-order-quantity-claims";

export {
  type EconomicOrderQuantityCustom,
  type EconomicOrderQuantityFacts,
  type EconomicOrderQuantityFigures,
  type EconomicOrderQuantityInput,
  type EconomicOrderQuantityOutcome,
  type EconomicOrderQuantityResult,
  calculateEconomicOrderQuantity,
} from "@erp/core/contracts/economic-order-quantity";
export {
  type EconomicOrderQuantityClaims,
  economicOrderQuantityClaims,
} from "@erp/core/contracts/economic-order-quantity-claims";
export { economicOrderQuantityInputSchema } from "@erp/core/contracts/economic-order-quantity-schema";

/** The whitelist (D1142 ④): no `status` (UI state), no Q* or candidates (page-only rows). */
export type EconomicOrderQuantityContextResult = Pick<
  EconomicOrderQuantityFigures,
  | "quantity"
  | "orders"
  | "orderingCost"
  | "holdingCost"
  | "safetyStockCost"
  | "total"
  | "leadDemand"
  | "reorderPoint"
  | "custom"
>;

/** The figures the model may see, in the whitelist's order; `custom` only with a custom quantity. */
export function economicOrderQuantityContextResult(
  figures: EconomicOrderQuantityFigures,
): EconomicOrderQuantityContextResult {
  return {
    quantity: figures.quantity,
    orders: figures.orders,
    orderingCost: figures.orderingCost,
    holdingCost: figures.holdingCost,
    safetyStockCost: figures.safetyStockCost,
    total: figures.total,
    leadDemand: figures.leadDemand,
    reorderPoint: figures.reorderPoint,
    ...(figures.custom && { custom: figures.custom }),
  };
}

/**
 * The claims of a context or request, decided from facts recomputed from its input (D1142 ⑤):
 * the server never takes facts from the client, and they never leave it.
 */
export function economicOrderQuantityInputClaims({
  input,
}: {
  readonly input: EconomicOrderQuantityInput;
}): EconomicOrderQuantityClaims {
  const { facts } = calculateEconomicOrderQuantity(input);
  if (!facts) throw new TypeError("economicOrderQuantity input expected");
  return economicOrderQuantityClaims(facts);
}

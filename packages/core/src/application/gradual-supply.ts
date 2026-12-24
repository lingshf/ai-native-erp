// FAMA-95 (D1353): the server side of MA-44 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `gradualSupplyClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/gradual-supply.ts) and the demo answer (infra demo-ai-gradual-supply.ts)
// only read it, with the words of -claim-text.ts.
import type {
  GradualSupplyBuyFigures,
  GradualSupplyClaims,
  GradualSupplyFigures,
  GradualSupplyMakeFigures,
} from "@erp/core/contracts/gradual-supply";

export {
  type GradualSupplyBuyFigures,
  type GradualSupplyClaimFigures,
  type GradualSupplyClaims,
  type GradualSupplyFigures,
  type GradualSupplyInput,
  type GradualSupplyInvalid,
  type GradualSupplyMakeFigures,
  type GradualSupplyResult,
  calculateGradualSupply,
  gradualSupplyClaimFigures,
  gradualSupplyClaimText,
  gradualSupplyClaimValues,
  gradualSupplyFactsText,
  gradualSupplyFieldIssues,
  gradualSupplyFields,
  gradualSupplyMethodText,
  gradualSupplyTeaching,
} from "@erp/core/contracts/gradual-supply";
export { gradualSupplyInputSchema } from "@erp/core/contracts/gradual-supply-schema";

/**
 * The whitelist (D1353): exactly three keys. Each option's shown values and the claims; the eight
 * inputs are only in `input`.
 */
export interface GradualSupplyContextResult {
  readonly make: GradualSupplyMakeFigures;
  readonly buy: GradualSupplyBuyFigures;
  readonly claims: GradualSupplyClaims;
}

const buyFigures = (column: GradualSupplyBuyFigures): GradualSupplyBuyFigures => ({
  carryingCost: column.carryingCost,
  lot: column.lot,
  peakStock: column.peakStock,
  averageStock: column.averageStock,
  lotsPerYear: column.lotsPerYear,
  inventoryCost: column.inventoryCost,
  acquisitionCost: column.acquisitionCost,
  totalCost: column.totalCost,
});

/** The making column in the whitelist's order: the delivery days follow the lot. */
const makeFigures = (column: GradualSupplyMakeFigures): GradualSupplyMakeFigures => {
  const { carryingCost, lot, ...rest } = buyFigures(column);
  return { carryingCost, lot, deliveryDays: column.deliveryDays, ...rest };
};

/** The figures the model may see, in the whitelist's order. */
export function gradualSupplyContextResult(
  figures: GradualSupplyFigures,
): GradualSupplyContextResult {
  const { claims } = figures;
  return {
    make: makeFigures(figures.make),
    buy: buyFigures(figures.buy),
    claims: { cheaper: claims.cheaper, tradeOff: claims.tradeOff },
  };
}

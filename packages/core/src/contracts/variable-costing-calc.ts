import { roundedUnits } from "./exact-decimal.ts";

// FAMA-39 (D1090): MA-16's exact layer. Amounts are whole cents and quantities whole units, all
// BigInt. Inventory flows first in, first out; the current period's fixed overhead left in ending
// inventory is F × endingFromCurrent / P rounded to the cent (half away from zero) — the one
// rounding. Every other figure is a product, sum or difference of these, so the two operating
// profits differ by exactly endingFixed − beginningFixed.

/** A valid input set: amounts in cents, quantities in units. */
export interface VariableCostingBasis {
  readonly unitPrice: bigint;
  readonly unitVariableProductionCost: bigint;
  readonly fixedManufacturingOverhead: bigint;
  readonly unitVariableSellingAdmin: bigint;
  readonly fixedSellingAdmin: bigint;
  readonly beginningUnits: bigint;
  readonly beginningFixedOverheadPerUnit: bigint;
  readonly productionUnits: bigint;
  readonly salesUnits: bigint;
}

/** Which inventory each unit sold and each unit left came from. */
export interface InventoryFlow {
  readonly soldFromBeginning: bigint;
  readonly soldFromCurrent: bigint;
  readonly endingFromBeginning: bigint;
  readonly endingFromCurrent: bigint;
  readonly endingUnits: bigint;
}
/** The fixed manufacturing overhead held in inventory and how the difference splits. */
export interface FixedOverheadInInventory {
  readonly beginningFixed: bigint;
  readonly endingFixed: bigint;
  readonly releasedFixed: bigint;
  readonly retainedCurrentFixed: bigint;
}
export interface ExactVariableCosting extends InventoryFlow, FixedOverheadInInventory {
  readonly revenue: bigint;
  readonly variableCostOfGoodsSold: bigint;
  readonly variableSellingAdmin: bigint;
  readonly contributionMargin: bigint;
  readonly variableProfit: bigint;
  readonly costOfGoodsSold: bigint;
  readonly grossProfit: bigint;
  readonly absorptionProfit: bigint;
  /** absorptionProfit − variableProfit. */
  readonly difference: bigint;
}

const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** First in, first out: the beginning units are sold before the period's own. */
export function inventoryFlow(basis: VariableCostingBasis): InventoryFlow {
  const soldFromBeginning = min(basis.salesUnits, basis.beginningUnits);
  const soldFromCurrent = basis.salesUnits - soldFromBeginning;
  const endingFromBeginning = basis.beginningUnits - soldFromBeginning;
  const endingFromCurrent = basis.productionUnits - soldFromCurrent;
  const endingUnits = endingFromBeginning + endingFromCurrent;
  return {
    soldFromBeginning,
    soldFromCurrent,
    endingFromBeginning,
    endingFromCurrent,
    endingUnits,
  };
}

function fixedInInventory(basis: VariableCostingBasis, flow: InventoryFlow) {
  const b = basis.beginningFixedOverheadPerUnit;
  const retainedCurrentFixed = roundedUnits(
    basis.fixedManufacturingOverhead * flow.endingFromCurrent,
    basis.productionUnits,
  );
  return {
    beginningFixed: basis.beginningUnits * b,
    endingFixed: flow.endingFromBeginning * b + retainedCurrentFixed,
    releasedFixed: flow.soldFromBeginning * b,
    retainedCurrentFixed,
  };
}

/** Both income statements of one valid basis, in cents. */
export function variableCostingExact(basis: VariableCostingBasis): ExactVariableCosting {
  const flow = inventoryFlow(basis);
  const fixed = fixedInInventory(basis, flow);
  const S = basis.salesUnits;
  const revenue = S * basis.unitPrice;
  const variableCostOfGoodsSold = S * basis.unitVariableProductionCost;
  const variableSellingAdmin = S * basis.unitVariableSellingAdmin;
  const contributionMargin = revenue - variableCostOfGoodsSold - variableSellingAdmin;
  const periodFixed = basis.fixedManufacturingOverhead + basis.fixedSellingAdmin;
  const variableProfit = contributionMargin - periodFixed;
  const costOfGoodsSold =
    variableCostOfGoodsSold +
    basis.fixedManufacturingOverhead +
    fixed.beginningFixed -
    fixed.endingFixed;
  const grossProfit = revenue - costOfGoodsSold;
  const absorptionProfit = grossProfit - variableSellingAdmin - basis.fixedSellingAdmin;
  return {
    ...flow,
    ...fixed,
    revenue,
    variableCostOfGoodsSold,
    variableSellingAdmin,
    contributionMargin,
    variableProfit,
    costOfGoodsSold,
    grossProfit,
    absorptionProfit,
    difference: absorptionProfit - variableProfit,
  };
}

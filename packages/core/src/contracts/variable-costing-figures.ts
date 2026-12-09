import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type VariableCostingBasis, variableCostingExact } from "./variable-costing-calc.ts";

// FAMA-39 (D1090): MA-16's shown layer, both the page's result and the interpret context's (the
// whitelist is the same). Amounts are two-place strings of the exact layer's cents; the unit fixed
// overhead F / P is shown to four places and takes part in no calculation (S56 rule 1).

export type VariableCostingDirection = "absorptionHigher" | "equal" | "variableHigher";

/** The contribution format; keys in this order. */
export interface VariableCostingStatement {
  readonly revenue: string;
  readonly variableCostOfGoodsSold: string;
  readonly variableSellingAdmin: string;
  readonly contributionMargin: string;
  readonly fixedManufacturingOverhead: string;
  readonly fixedSellingAdmin: string;
  readonly operatingProfit: string;
}
/** The functional format; keys in this order. */
export interface AbsorptionCostingStatement {
  readonly revenue: string;
  readonly costOfGoodsSold: string;
  readonly grossProfit: string;
  readonly variableSellingAdmin: string;
  readonly fixedSellingAdmin: string;
  readonly operatingProfit: string;
}
/** The units left at the end and the inventory each came from. */
export interface EndingInventory {
  readonly units: number;
  readonly fromBeginning: number;
  readonly fromCurrent: number;
}
/** Exactly these keys, in this order, on the page and in the context (D1090). */
export interface VariableCostingFigures {
  readonly status: "ok";
  readonly variableCosting: VariableCostingStatement;
  readonly absorptionCosting: AbsorptionCostingStatement;
  readonly endingInventory: EndingInventory;
  readonly unitFixedOverheadShown: string;
  readonly beginningFixed: string;
  readonly endingFixed: string;
  readonly releasedFixed: string;
  readonly retainedCurrentFixed: string;
  readonly difference: string;
  readonly direction: VariableCostingDirection;
}

const money = (cents: bigint) => fixed(cents, 2);

/** Absorption higher, equal or lower, by the sign of the difference alone (D1090 ④). */
export function directionOf(difference: bigint): VariableCostingDirection {
  if (difference > 0n) return "absorptionHigher";
  return difference < 0n ? "variableHigher" : "equal";
}

/** The shown figures of one valid basis. */
export function variableCostingShown(basis: VariableCostingBasis): VariableCostingFigures {
  const exact = variableCostingExact(basis);
  const F = basis.fixedManufacturingOverhead;
  return {
    status: "ok",
    variableCosting: {
      revenue: money(exact.revenue),
      variableCostOfGoodsSold: money(exact.variableCostOfGoodsSold),
      variableSellingAdmin: money(exact.variableSellingAdmin),
      contributionMargin: money(exact.contributionMargin),
      fixedManufacturingOverhead: money(F),
      fixedSellingAdmin: money(basis.fixedSellingAdmin),
      operatingProfit: money(exact.variableProfit),
    },
    absorptionCosting: {
      revenue: money(exact.revenue),
      costOfGoodsSold: money(exact.costOfGoodsSold),
      grossProfit: money(exact.grossProfit),
      variableSellingAdmin: money(exact.variableSellingAdmin),
      fixedSellingAdmin: money(basis.fixedSellingAdmin),
      operatingProfit: money(exact.absorptionProfit),
    },
    endingInventory: {
      units: Number(exact.endingUnits),
      fromBeginning: Number(exact.endingFromBeginning),
      fromCurrent: Number(exact.endingFromCurrent),
    },
    // Cents × 100 / P is F / P in ten-thousandths.
    unitFixedOverheadShown: fixed(roundedUnits(F * 100n, basis.productionUnits), 4),
    beginningFixed: money(exact.beginningFixed),
    endingFixed: money(exact.endingFixed),
    releasedFixed: money(exact.releasedFixed),
    retainedCurrentFixed: money(exact.retainedCurrentFixed),
    difference: money(exact.difference),
    direction: directionOf(exact.difference),
  };
}

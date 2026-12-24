import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type GradualSupplyClaims,
  type GradualSupplyCostBasis,
  type GradualSupplyRatio,
  gradualSupplyClaims,
} from "./gradual-supply-claims.ts";
import { GRADUAL_SUPPLY_RATE_UNITS, type GradualSupplyUnits } from "./gradual-supply-fields.ts";
import { integerSquareRoot } from "./integer-square-root.ts";

// FAMA-95 (D1353): the one whole-set rule, judged once the eight fields are valid, and every shown
// figure. Making follows the gradual supply model with f = 1 − d/p; buying the basic model with
// f = 1; both columns come from the same `columnFigures`. Money and daily quantities are in
// hundredths and the rate in 0.01%, so each value under a square root is kept as an exact fraction
// of its square in hundredths² and shown as MA-20 shows Q* (economic-order-quantity-calc.ts): the
// root of ⌊x × 100⌋ to thousandths, then (+5) ÷ 10, i.e. half up to 0.01. The carrying cost per
// unit and the acquisition cost are rounded once, half away from zero (roundedUnits).

/** The one whole-set rule: daily output must be above daily usage, or 1 − d/p ≤ 0. */
export const gradualSupplyRuleCodes = ["output_not_above_usage"] as const;
export type GradualSupplyRuleCode = (typeof gradualSupplyRuleCodes)[number];
/** The whole-set rule is broken: its issue, without a field. */
export interface GradualSupplyInvalid {
  readonly status: "invalid";
  readonly issues: readonly { readonly path: readonly []; readonly code: GradualSupplyRuleCode }[];
}

/** The buying column's shown values, as decimal strings with two places. */
export interface GradualSupplyBuyFigures {
  readonly carryingCost: string;
  readonly lot: string;
  readonly peakStock: string;
  readonly averageStock: string;
  readonly lotsPerYear: string;
  readonly inventoryCost: string;
  readonly acquisitionCost: string;
  readonly totalCost: string;
}
/** The making column's shown values: the buying column's and the delivery days per lot. */
export interface GradualSupplyMakeFigures extends GradualSupplyBuyFigures {
  readonly deliveryDays: string;
}
/** Every shown figure and the claims. */
export interface GradualSupplyFigures {
  readonly status: "calculated";
  readonly make: GradualSupplyMakeFigures;
  readonly buy: GradualSupplyBuyFigures;
  readonly claims: GradualSupplyClaims;
}

/** Hundredths² per whole unit²: (10²)². */
const HUNDREDTHS_SQUARED = 10_000n;

/** One column's inputs, all in hundredths: the setup or order cost, unit cost and f = n ÷ d. */
interface Column {
  readonly costPerLot: bigint;
  readonly unitCost: bigint;
  readonly usedShare: GradualSupplyRatio;
}

const ratio = (numerator: bigint, denominator: bigint): GradualSupplyRatio => ({
  numerator,
  denominator,
});
const scaled = (square: GradualSupplyRatio, numerator: bigint, denominator = 1n) =>
  ratio(square.numerator * numerator, square.denominator * denominator);

/** √x in hundredths, half up, from x = the exact square in hundredths². */
function rootHundredths(square: GradualSupplyRatio): bigint {
  const thousandths = integerSquareRoot((square.numerator * 100n) / square.denominator);
  return (thousandths + 5n) / 10n;
}
const rootText = (square: GradualSupplyRatio) => fixed(rootHundredths(square), 2);

/** The exact squares of one column's root values, each in hundredths². */
function columnSquares(units: GradualSupplyUnits, column: Column) {
  const { annualDemand: demand, carryingRate: rate } = units;
  const { costPerLot, unitCost, usedShare: f } = column;
  const holding = unitCost * rate * f.numerator;
  // Q² = 2KD ÷ (Kc × f), with Kc = U × r ÷ 10⁴ in hundredths; in hundredths² it gains (10²)².
  const lot = ratio(2n * costPerLot * demand * HUNDREDTHS_SQUARED ** 2n * f.denominator, holding);
  const peak = scaled(lot, f.numerator ** 2n, f.denominator ** 2n);
  return {
    lot,
    peak,
    average: scaled(peak, 1n, 4n),
    // (D ÷ Q)² in hundredths² = D² × 10⁸ ÷ Q² (hundredths²) = D × U × r × f ÷ 2K.
    lotsPerYear: ratio(demand * holding, 2n * costPerLot * f.denominator),
    // TC² = 2KD × Kc × f, in cents².
    inventory: ratio(2n * costPerLot * demand * holding, HUNDREDTHS_SQUARED * f.denominator),
  };
}

/** One column's shown values and the exact costs its claims are judged on. */
function columnFigures(units: GradualSupplyUnits, column: Column) {
  const squares = columnSquares(units, column);
  const acquisition = units.annualDemand * column.unitCost;
  const inventoryCents = rootHundredths(squares.inventory);
  const figures: GradualSupplyBuyFigures = {
    carryingCost: fixed(
      roundedUnits(column.unitCost * units.carryingRate, GRADUAL_SUPPLY_RATE_UNITS),
      2,
    ),
    lot: rootText(squares.lot),
    peakStock: rootText(squares.peak),
    averageStock: rootText(squares.average),
    lotsPerYear: rootText(squares.lotsPerYear),
    inventoryCost: fixed(inventoryCents, 2),
    acquisitionCost: fixed(acquisition, 2),
    // D × U is whole cents, so the total is the acquisition plus the shown inventory cost.
    totalCost: fixed(acquisition + inventoryCents, 2),
  };
  const basis: GradualSupplyCostBasis = { acquisition, inventorySquared: squares.inventory };
  return { figures, basis, lotSquared: squares.lot };
}

/** The first whole-set rule the input breaks, or undefined. */
export const gradualSupplyRule = (units: GradualSupplyUnits): GradualSupplyRuleCode | undefined =>
  units.dailyOutput <= units.dailyUsage ? "output_not_above_usage" : undefined;

/** MA-44's shown figures and claims from valid input, or the whole-set rule it breaks. */
export function gradualSupplyFigures(
  units: GradualSupplyUnits,
): GradualSupplyFigures | GradualSupplyInvalid {
  const rule = gradualSupplyRule(units);
  if (rule) return { status: "invalid", issues: [{ path: [], code: rule }] };
  const { dailyOutput, dailyUsage } = units;
  const make = columnFigures(units, {
    costPerLot: units.setupCost,
    unitCost: units.makeUnitCost,
    usedShare: ratio(dailyOutput - dailyUsage, dailyOutput),
  });
  const buy = columnFigures(units, {
    costPerLot: units.orderCost,
    unitCost: units.buyUnitPrice,
    usedShare: ratio(1n, 1n),
  });
  // Days per lot = Q ÷ p, p in hundredths of a piece: (Q ÷ p)² gains (10²)² ÷ p².
  const deliveryDays = rootText(scaled(make.lotSquared, HUNDREDTHS_SQUARED, dailyOutput ** 2n));
  return {
    status: "calculated",
    make: { ...make.figures, deliveryDays },
    buy: buy.figures,
    claims: gradualSupplyClaims(make.basis, buy.basis),
  };
}

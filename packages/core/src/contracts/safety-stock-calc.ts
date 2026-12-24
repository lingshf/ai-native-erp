import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type SafetyStockClaims, safetyStockClaims } from "./safety-stock-claims.ts";
import {
  SAFETY_STOCK_PERCENT_UNITS,
  type SafetyStockLevelUnits,
  type SafetyStockUnits,
} from "./safety-stock-fields.ts";

// FAMA-93 (D1348 ③④): the two whole-set rules, judged in order once the thirteen fields are
// valid, and every shown figure. Demand is in pieces and probabilities in 0.01%, so every
// quantity below is a whole number of 10⁻⁴ pieces (stock) or 10⁻⁸ pieces (shortage), and every
// cost a whole number of 10⁻¹⁰ cents. Each shown value is rounded once from its exact value to
// 0.01, half away from zero (roundedUnits); the total is never the sum of two shown values.

/** The two whole-set rules, judged in this order; the first broken one blocks. */
export const safetyStockRuleCodes = ["probability_sum", "levels_not_increasing"] as const;
export type SafetyStockRuleCode = (typeof safetyStockRuleCodes)[number];
/** A whole-set rule is broken: its issue, without a field. */
export interface SafetyStockInvalid {
  readonly status: "invalid";
  readonly issues: readonly { readonly path: readonly []; readonly code: SafetyStockRuleCode }[];
}

/** One candidate reorder point's six shown values, as decimal strings with two places. */
export interface SafetyStockOptionFigures {
  readonly safetyStock: string;
  readonly reorderPoint: string;
  readonly expectedShortage: string;
  readonly stockoutCost: string;
  readonly carryingCost: string;
  readonly totalCost: string;
}
/** Every shown figure as a decimal string, the lowest-cost option and the claims. */
export interface SafetyStockFigures {
  readonly status: "calculated";
  readonly meanDemand: string;
  /** The candidates, safety stock rising. */
  readonly options: readonly SafetyStockOptionFigures[];
  readonly lowest: SafetyStockOptionFigures;
  /** The lowest option's place in `options`: the first of the lowest exact totals. */
  readonly lowestIndex: number;
  /** Whether another option has the same exact total: the page's tie footnote, not a claim. */
  readonly tie: boolean;
  readonly claims: SafetyStockClaims;
}

/** Pieces to 10⁻⁴ pieces: the scale of a probability-weighted demand. */
const STOCK_SCALE = SAFETY_STOCK_PERCENT_UNITS;
/** 10⁻⁴ pieces, 10⁻⁸ pieces and 10⁻¹⁰ cents to hundredths for display. */
const STOCK_TO_HUNDREDTHS = 100n;
const SHORTAGE_TO_HUNDREDTHS = 1_000_000n;
const COST_TO_CENTS = 10_000_000_000n;
/** Brings a carrying cost (10⁻⁴ pieces × cents) to the stockout cost's scale (10⁻¹⁰ cents). */
const CARRYING_TO_COST = 1_000_000n;

/** Each demand level against the one above it. */
const increasing = (levels: readonly SafetyStockLevelUnits[]) =>
  levels.every((level, row) => row === 0 || (levels[row - 1]?.demand ?? 0n) < level.demand);

/** The first whole-set rule the input breaks, or undefined. */
export function safetyStockRule(units: SafetyStockUnits): SafetyStockRuleCode | undefined {
  const total = units.levels.reduce((sum, level) => sum + level.probability, 0n);
  if (total !== SAFETY_STOCK_PERCENT_UNITS) return "probability_sum";
  if (!increasing(units.levels)) return "levels_not_increasing";
  return undefined;
}

/** One candidate's exact values: stock in 10⁻⁴ pieces, shortage 10⁻⁸, costs 10⁻¹⁰ cents. */
interface OptionUnits {
  readonly safetyStock: bigint;
  readonly reorderPoint: bigint;
  readonly expectedShortage: bigint;
  readonly stockoutCost: bigint;
  readonly carryingCost: bigint;
  readonly totalCost: bigint;
}

/** Mean lead-time demand in 10⁻⁴ pieces: Σ demand × probability. */
const meanDemandUnits = (units: SafetyStockUnits) =>
  units.levels.reduce((sum, level) => sum + level.demand * level.probability, 0n);

/** A list with at least one item, so its first item needs no fallback. */
type NonEmpty<T> = readonly [T, ...T[]];

/** The candidate reorder points, rising: the mean, then each likely level above it. */
function reorderPoints(units: SafetyStockUnits, mean: bigint): NonEmpty<bigint> {
  const above = units.levels
    .filter((level) => level.probability > 0n)
    .map((level) => level.demand * STOCK_SCALE)
    .filter((point) => point > mean);
  return [mean, ...above];
}

/** One candidate's exact values at reorder point `reorderPoint`. */
function optionUnits(units: SafetyStockUnits, mean: bigint, reorderPoint: bigint): OptionUnits {
  const expectedShortage = units.levels.reduce((sum, level) => {
    const short = level.demand * STOCK_SCALE - reorderPoint;
    return short > 0n ? sum + short * level.probability : sum;
  }, 0n);
  const safetyStock = reorderPoint - mean;
  const stockoutCost = units.stockoutCostPerUnit * units.ordersPerYear * expectedShortage;
  const carryingCost = safetyStock * units.carryingCostPerUnit * CARRYING_TO_COST;
  return {
    safetyStock,
    reorderPoint,
    expectedShortage,
    stockoutCost,
    carryingCost,
    totalCost: stockoutCost + carryingCost,
  };
}

/** One candidate's shown values, each rounded once from its exact value. */
function optionFigures(option: OptionUnits): SafetyStockOptionFigures {
  const shown = (value: bigint, scale: bigint) => fixed(roundedUnits(value, scale), 2);
  return {
    safetyStock: shown(option.safetyStock, STOCK_TO_HUNDREDTHS),
    reorderPoint: shown(option.reorderPoint, STOCK_TO_HUNDREDTHS),
    expectedShortage: shown(option.expectedShortage, SHORTAGE_TO_HUNDREDTHS),
    stockoutCost: shown(option.stockoutCost, COST_TO_CENTS),
    carryingCost: shown(option.carryingCost, COST_TO_CENTS),
    totalCost: shown(option.totalCost, COST_TO_CENTS),
  };
}

/** The first option with the lowest exact total, i.e. the smaller safety stock on a tie. */
function lowestOf([first, ...rest]: NonEmpty<OptionUnits>) {
  return rest.reduce(
    (best, option, at) =>
      option.totalCost < best.option.totalCost ? { option, index: at + 1 } : best,
    { option: first, index: 0 },
  );
}

/** MA-43's shown figures and claims from valid input, or the first whole-set rule it breaks. */
export function safetyStockFigures(
  units: SafetyStockUnits,
): SafetyStockFigures | SafetyStockInvalid {
  const rule = safetyStockRule(units);
  if (rule) return { status: "invalid", issues: [{ path: [], code: rule }] };
  const mean = meanDemandUnits(units);
  const atPoint = (point: bigint) => optionUnits(units, mean, point);
  const [meanPoint, ...abovePoints] = reorderPoints(units, mean);
  const exact: NonEmpty<OptionUnits> = [atPoint(meanPoint), ...abovePoints.map(atPoint)];
  const { option: lowest, index: lowestIndex } = lowestOf(exact);
  const options = exact.map(optionFigures);
  return {
    status: "calculated",
    meanDemand: fixed(roundedUnits(mean, STOCK_TO_HUNDREDTHS), 2),
    options,
    lowest: optionFigures(lowest),
    lowestIndex,
    tie: exact.filter((option) => option.totalCost === lowest.totalCost).length > 1,
    claims: safetyStockClaims(lowest),
  };
}

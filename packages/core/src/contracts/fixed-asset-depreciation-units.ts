import { money } from "./debt-investment-figures.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-40 (D1091): FA-20's units-of-production method, the fourth choice beside the three yearly
// schedules. Three whole-number fields, required with this method only. The period's depreciation
// is the difference of two running totals, each round(D × units reached / total units), so the
// periods of any split add up to D exactly (D1086 ③). D / total units is shown, never multiplied.

export const unitsFields = ["totalUnits", "priorUnits", "periodUnits"] as const;
export type UnitsField = (typeof unitsFields)[number];
export type UnitsFieldCode =
  | "invalid_integer"
  | "too_small"
  | "too_large"
  | "required"
  | "not_applicable";
export type UnitsInputs = { readonly [F in UnitsField]?: string };

const MAX_UNITS = 999_999_999n;
const WHOLE = /^-?(?:0|[1-9]\d{0,11})$/u;
const minimum: Record<UnitsField, bigint> = { totalUnits: 1n, priorUnits: 0n, periodUnits: 0n };

/** The bounds as text, for the page's "too small" and "too large" messages. */
export const unitsLimits = (field: UnitsField) => ({
  min: String(minimum[field]),
  max: String(MAX_UNITS),
});

/** One field's problem against its own bounds, before the other units are looked at. */
function ownUnitsIssue(field: UnitsField, value: string | undefined): UnitsFieldCode | undefined {
  if (value === undefined) return "required";
  if (!WHOLE.test(value)) return "invalid_integer";
  const size = BigInt(value);
  if (size < minimum[field]) return "too_small";
  return size > MAX_UNITS ? "too_large" : undefined;
}

/** The units of `field` when it is well-formed and within its own bounds. */
function wholeOf(inputs: UnitsInputs, field: UnitsField): bigint | undefined {
  const value = inputs[field];
  return value === undefined || ownUnitsIssue(field, value) ? undefined : BigInt(value);
}

/**
 * The cross-field ceiling: prior units up to the total, the period's up to what the total leaves
 * after the prior units. Undefined while a field it depends on is itself wrong.
 */
function ceilingOf(inputs: UnitsInputs, field: UnitsField): bigint | undefined {
  const total = wholeOf(inputs, "totalUnits");
  if (field === "totalUnits" || total === undefined) return undefined;
  if (field === "priorUnits") return total;
  const prior = wholeOf(inputs, "priorUnits");
  return prior === undefined || prior > total ? undefined : total - prior;
}

/**
 * One units field's problem: with units of production its own bounds then the cross-field ceiling
 * (`too_large`); with any other method a sent value is `not_applicable`, never silently ignored.
 */
export function unitsFieldIssue(
  field: UnitsField,
  inputs: UnitsInputs,
  applies: boolean,
): UnitsFieldCode | undefined {
  if (!applies) return inputs[field] === undefined ? undefined : "not_applicable";
  const own = ownUnitsIssue(field, inputs[field]);
  if (own) return own;
  const ceiling = ceilingOf(inputs, field);
  return ceiling !== undefined && BigInt(inputs[field] ?? "0") > ceiling ? "too_large" : undefined;
}

/** Valid units of production in whole units. */
export interface UnitsBasis {
  readonly total: bigint;
  readonly prior: bigint;
  readonly period: bigint;
}
export const unitsBasisOf = (inputs: UnitsInputs): UnitsBasis => ({
  total: BigInt(inputs.totalUnits ?? "1"),
  prior: BigInt(inputs.priorUnits ?? "0"),
  period: BigInt(inputs.periodUnits ?? "0"),
});

/** The exact period in cents: running totals A0 (before) and A1 (after), the period A1 − A0. */
export interface ExactUnitsPeriod {
  readonly priorAccumulated: bigint;
  readonly periodDepreciation: bigint;
  readonly accumulated: bigint;
}

/** A0 = round(D × prior / total), A1 = round(D × (prior + period) / total), half away from zero. */
export function unitsOfProductionPeriod(depreciable: bigint, units: UnitsBasis): ExactUnitsPeriod {
  const reached = (count: bigint) => roundedUnits(depreciable * count, units.total);
  const priorAccumulated = reached(units.prior);
  const accumulated = reached(units.prior + units.period);
  return { priorAccumulated, periodDepreciation: accumulated - priorAccumulated, accumulated };
}

/** The shown period; exactly these six keys, in this order (D1091). */
export interface UnitsOfProductionFigures {
  /** D / total units to four places; shown only, never used in a calculation. */
  readonly unitRateShown: string;
  readonly priorAccumulated: string;
  readonly periodDepreciation: string;
  readonly accumulated: string;
  readonly carryingAmount: string;
  readonly remainingDepreciable: string;
}

/** The shown period of an asset of `cost` and depreciable amount `depreciable`, in cents. */
export function unitsOfProductionShown(
  cost: bigint,
  depreciable: bigint,
  totalUnits: bigint,
  exact: ExactUnitsPeriod,
): UnitsOfProductionFigures {
  return {
    unitRateShown: fixed(roundedUnits(depreciable * 100n, totalUnits), 4),
    priorAccumulated: money(exact.priorAccumulated),
    periodDepreciation: money(exact.periodDepreciation),
    accumulated: money(exact.accumulated),
    carryingAmount: money(cost - exact.accumulated),
    remainingDepreciable: money(depreciable - exact.accumulated),
  };
}

import { money } from "./debt-investment-figures.ts";
import {
  type DepreciationBasis,
  type DepreciationMethod,
  depreciationMethods,
  type ExactDepreciationRow,
  type ExactDepreciationSchedule,
  everyYearEqual,
  scheduleOf,
} from "./fixed-asset-depreciation-calc.ts";
import {
  type UnitsBasis,
  type UnitsOfProductionFigures,
  unitsOfProductionPeriod,
  unitsOfProductionShown,
} from "./fixed-asset-depreciation-units.ts";

// FAMA-38 (D1086): FA-20's shown layer, the page's result and the interpret context. Amounts are
// two-place strings of the exact layer's cents. The selected method decides the schedule excerpt,
// `switchYear`, `cappedYear` (both null unless double declining), `equalYears` and the entry.
// FAMA-40 (D1091): units of production keeps the three schedules side by side, has no schedule of
// its own (no excerpt, `equalYears` false, so no claim about years), and adds `unitsOfProduction`;
// its entry is the period's.

export const fixedAssetDepreciationAccounts = [
  "administrativeExpenses",
  "accumulatedDepreciation",
] as const;
export type FixedAssetDepreciationAccount = (typeof fixedAssetDepreciationAccounts)[number];

/** One year; exactly these five keys (D1086). */
export interface DepreciationRow {
  readonly year: number;
  readonly opening: string;
  readonly depreciation: string;
  readonly accumulated: string;
  readonly closing: string;
}
/** One line of the first year's entry; exactly these three keys. */
export interface DepreciationEntryLine {
  readonly account: FixedAssetDepreciationAccount;
  readonly side: "debit" | "credit";
  readonly amount: string;
}
export type DepreciationByMethod<T> = { readonly [M in DepreciationMethod]: T };

interface DepreciationHead {
  readonly status: "ok";
  readonly method: DepreciationSelection["method"];
  readonly depreciableAmount: string;
  readonly firstYear: DepreciationByMethod<string>;
  readonly scheduleRows: number;
}
interface DepreciationTail {
  readonly switchYear: number | null;
  readonly cappedYear: number | null;
  readonly equalYears: boolean;
  /** Debit administrative expenses, credit accumulated depreciation; null when it is 0. */
  readonly entry: readonly DepreciationEntryLine[] | null;
  /** The period's figures, with units of production only. */
  readonly unitsOfProduction?: UnitsOfProductionFigures;
}
/** The page's result: every method's schedule side by side; keys in this order. */
export interface FixedAssetDepreciationFigures extends DepreciationHead, DepreciationTail {
  readonly schedules: DepreciationByMethod<readonly DepreciationRow[]>;
}
/** The context's result: exactly ten keys, the selected method's rows 1, 2 and n (D1086). */
export interface FixedAssetDepreciationContextResult extends DepreciationHead, DepreciationTail {
  readonly scheduleExcerpt: readonly DepreciationRow[];
}

const shownRow = (row: ExactDepreciationRow): DepreciationRow => ({
  year: row.year,
  opening: money(row.opening),
  depreciation: money(row.depreciation),
  accumulated: money(row.accumulated),
  closing: money(row.closing),
});

/** The entry of year 1 or of the period, or null when there is nothing to post. */
function entryOf(first: bigint): readonly DepreciationEntryLine[] | null {
  if (first === 0n) return null;
  const amount = money(first);
  return [
    { account: "administrativeExpenses", side: "debit", amount },
    { account: "accumulatedDepreciation", side: "credit", amount },
  ];
}

const byMethod = <T>(of: (method: DepreciationMethod) => T) =>
  Object.fromEntries(depreciationMethods.map((method) => [method, of(method)])) as {
    [M in DepreciationMethod]: T;
  };

/** The selected yearly method's tail: its switch and capped years, equal years and year 1's entry. */
function yearlyTail(schedule: ExactDepreciationSchedule): DepreciationTail {
  return {
    switchYear: schedule.switchYear,
    cappedYear: schedule.cappedYear,
    equalYears: everyYearEqual(schedule.rows),
    entry: entryOf(schedule.rows[0]?.depreciation ?? 0n),
  };
}

/** Units of production's tail: no schedule of its own, the period's figures and entry. */
function unitsTail(basis: DepreciationBasis, units: UnitsBasis): DepreciationTail {
  const depreciable = basis.cost - basis.residual;
  const exact = unitsOfProductionPeriod(depreciable, units);
  return {
    switchYear: null,
    cappedYear: null,
    equalYears: false,
    entry: entryOf(exact.periodDepreciation),
    unitsOfProduction: unitsOfProductionShown(basis.cost, depreciable, units.total, exact),
  };
}

/** The selected method; units of production carries its valid units. */
export type DepreciationSelection =
  | { readonly method: DepreciationMethod }
  | { readonly method: "unitsOfProduction"; readonly units: UnitsBasis };

/** The shown figures of a valid basis with `selection` selected. */
export function fixedAssetDepreciationShown(
  basis: DepreciationBasis,
  selection: DepreciationSelection,
): FixedAssetDepreciationFigures {
  const exact = byMethod((each) => scheduleOf[each](basis));
  const tail =
    "units" in selection ? unitsTail(basis, selection.units) : yearlyTail(exact[selection.method]);
  return {
    status: "ok",
    method: selection.method,
    depreciableAmount: money(basis.cost - basis.residual),
    firstYear: byMethod((each) => money(exact[each].rows[0]?.depreciation ?? 0n)),
    scheduleRows: basis.years,
    schedules: byMethod((each) => exact[each].rows.map(shownRow)),
    ...tail,
  };
}

/** Rows 1, 2 and n of the selected yearly method (every row once when n ≤ 3); none otherwise. */
function excerptOf({ method, schedules }: FixedAssetDepreciationFigures) {
  if (method === "unitsOfProduction") return [];
  const rows = schedules[method];
  return rows.length <= 3 ? rows : [...rows.slice(0, 2), ...rows.slice(-1)];
}

/** The context's result; `unitsOfProduction` only when that method is selected (D1091). */
export function fixedAssetDepreciationContextResult(
  result: FixedAssetDepreciationFigures,
): FixedAssetDepreciationContextResult {
  return {
    status: "ok",
    method: result.method,
    depreciableAmount: result.depreciableAmount,
    firstYear: result.firstYear,
    scheduleRows: result.scheduleRows,
    scheduleExcerpt: excerptOf(result),
    switchYear: result.switchYear,
    cappedYear: result.cappedYear,
    equalYears: result.equalYears,
    entry: result.entry,
    ...(result.unitsOfProduction && { unitsOfProduction: result.unitsOfProduction }),
  };
}

import { money } from "./debt-investment-figures.ts";
import {
  type DepreciationBasis,
  type DepreciationMethod,
  depreciationMethods,
  type ExactDepreciationRow,
  everyYearEqual,
  scheduleOf,
} from "./fixed-asset-depreciation-calc.ts";

// FAMA-38 (D1086): FA-20's shown layer, the page's result and the interpret context. Amounts are
// two-place strings of the exact layer's cents. The selected method decides the schedule excerpt,
// `switchYear`, `cappedYear` (both null unless double declining), `equalYears` and the entry.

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
  readonly method: DepreciationMethod;
  readonly depreciableAmount: string;
  readonly firstYear: DepreciationByMethod<string>;
  readonly scheduleRows: number;
}
interface DepreciationTail {
  readonly switchYear: number | null;
  readonly cappedYear: number | null;
  readonly equalYears: boolean;
  /** Debit administrative expenses, credit accumulated depreciation; null when year 1 is 0. */
  readonly entry: readonly DepreciationEntryLine[] | null;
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

/** Year 1's entry for the selected method, or null when there is nothing to post. */
function firstYearEntry(first: bigint): readonly DepreciationEntryLine[] | null {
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

/** The shown figures of a valid basis with `method` selected. */
export function fixedAssetDepreciationShown(
  basis: DepreciationBasis,
  method: DepreciationMethod,
): FixedAssetDepreciationFigures {
  const exact = byMethod((each) => scheduleOf[each](basis));
  const selected = exact[method];
  const first = (each: DepreciationMethod) => exact[each].rows[0]?.depreciation ?? 0n;
  return {
    status: "ok",
    method,
    depreciableAmount: money(basis.cost - basis.residual),
    firstYear: byMethod((each) => money(first(each))),
    scheduleRows: basis.years,
    schedules: byMethod((each) => exact[each].rows.map(shownRow)),
    switchYear: selected.switchYear,
    cappedYear: selected.cappedYear,
    equalYears: everyYearEqual(selected.rows),
    entry: firstYearEntry(first(method)),
  };
}

/** The context's result: rows 1, 2 and n of the selected method (every row once when n ≤ 3). */
export function fixedAssetDepreciationContextResult(
  result: FixedAssetDepreciationFigures,
): FixedAssetDepreciationContextResult {
  const rows = result.schedules[result.method];
  return {
    status: "ok",
    method: result.method,
    depreciableAmount: result.depreciableAmount,
    firstYear: result.firstYear,
    scheduleRows: result.scheduleRows,
    scheduleExcerpt: rows.length <= 3 ? rows : [...rows.slice(0, 2), ...rows.slice(-1)],
    switchYear: result.switchYear,
    cappedYear: result.cappedYear,
    equalYears: result.equalYears,
    entry: result.entry,
  };
}

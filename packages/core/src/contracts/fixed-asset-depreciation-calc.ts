import { roundedUnits } from "./exact-decimal.ts";

// FAMA-38 (D1086): FA-20's exact layer, three depreciation methods in whole cents (D11). Each
// method is a named function over cost C, residual value R and useful life n; D = C − R is the
// depreciable amount. Rounding is `roundedUnits`, half away from zero. Straight line and sum of
// the years' digits round the running total (cumulative rounding), so every method's years add up
// to D exactly. BigInt throughout: the largest intermediate is about 10^14 cents.

export const depreciationMethods = ["straightLine", "doubleDeclining", "sumOfYears"] as const;
export type DepreciationMethod = (typeof depreciationMethods)[number];
/** FAMA-40 (D1091): the page's choices, the three yearly schedules and units of production. */
export const depreciationMethodChoices = [...depreciationMethods, "unitsOfProduction"] as const;
export type DepreciationMethodChoice = (typeof depreciationMethodChoices)[number];

/** One year of a schedule, in cents. */
export interface ExactDepreciationRow {
  readonly year: number;
  readonly opening: bigint;
  readonly depreciation: bigint;
  readonly accumulated: bigint;
  readonly closing: bigint;
}
/** A method's schedule; the double-declining one also names its switch and capped years. */
export interface ExactDepreciationSchedule {
  readonly rows: readonly ExactDepreciationRow[];
  readonly switchYear: number | null;
  readonly cappedYear: number | null;
}
export interface DepreciationBasis {
  readonly cost: bigint;
  readonly residual: bigint;
  readonly years: number;
}

/** Rows from each year's depreciation: opening, accumulated and closing follow from the cost. */
function rowsOf(cost: bigint, amounts: readonly bigint[]): ExactDepreciationRow[] {
  let accumulated = 0n;
  return amounts.map((depreciation, index) => {
    const opening = cost - accumulated;
    accumulated += depreciation;
    return { year: index + 1, opening, depreciation, accumulated, closing: cost - accumulated };
  });
}

/** Each year's share of `total` from running totals round(total × reached(k) / whole). */
function cumulativeShares(
  total: bigint,
  years: number,
  reached: (year: number) => bigint,
  whole: bigint,
): bigint[] {
  const amounts: bigint[] = [];
  let previous = 0n;
  for (let year = 1; year <= years; year++) {
    const running = roundedUnits(total * reached(year), whole);
    amounts.push(running - previous);
    previous = running;
  }
  return amounts;
}

/** Straight line: running total round(D × k / n); years may differ by 0.01. */
export function straightLineSchedule({ cost, residual, years }: DepreciationBasis) {
  const amounts = cumulativeShares(cost - residual, years, BigInt, BigInt(years));
  return { rows: rowsOf(cost, amounts), switchYear: null, cappedYear: null };
}

/** Sum of the years' digits: weights n, n − 1, …, 1 over T = n(n + 1)/2, running totals rounded. */
export function sumOfYearsSchedule({ cost, residual, years }: DepreciationBasis) {
  const n = BigInt(years);
  const weightsTo = (year: number) => {
    const k = BigInt(year);
    return k * n - (k * (k - 1n)) / 2n;
  };
  const amounts = cumulativeShares(cost - residual, years, weightsTo, (n * (n + 1n)) / 2n);
  return { rows: rowsOf(cost, amounts), switchYear: null, cappedYear: null };
}

/**
 * Double declining balance: years 1 … n − 2 take round(opening × 2 / n) without deducting R, but
 * never below R (the first year held there is `cappedYear`); from `switchYear` = max(n − 1, 1) the
 * last min(2, n) years share opening − R evenly, running totals rounded.
 */
export function doubleDecliningSchedule({
  cost,
  residual,
  years,
}: DepreciationBasis): ExactDepreciationSchedule {
  const switchYear = Math.max(years - 1, 1);
  const amounts: bigint[] = [];
  let book = cost;
  let cappedYear: number | null = null;
  for (let year = 1; year < switchYear; year++) {
    const declining = roundedUnits(book * 2n, BigInt(years));
    const room = book - residual;
    if (declining >= room && cappedYear === null) cappedYear = year;
    const depreciation = declining < room ? declining : room;
    amounts.push(depreciation);
    book -= depreciation;
  }
  const last = years - switchYear + 1;
  amounts.push(...cumulativeShares(book - residual, last, BigInt, BigInt(last)));
  return { rows: rowsOf(cost, amounts), switchYear, cappedYear };
}

export const scheduleOf: Record<
  DepreciationMethod,
  (basis: DepreciationBasis) => ExactDepreciationSchedule
> = {
  straightLine: straightLineSchedule,
  doubleDeclining: doubleDecliningSchedule,
  sumOfYears: sumOfYearsSchedule,
};

/** Every year's depreciation equals the first's, judged row by row. */
export const everyYearEqual = (rows: readonly ExactDepreciationRow[]) =>
  rows.every((row) => row.depreciation === rows[0]?.depreciation);

import type { FlexibleBudgetInputs } from "./flexible-budget.ts";

// FAMA-12 (D903): MA-5's two tables, computed exactly. Inputs become BigInt millionths; each base
// cell is one product rounded once, half away from zero, to cents. Totals, contribution, profit
// and every variance are then sums of cents, so each identity of the tables holds exactly.
export const flexibleBudgetRowKeys = [
  "revenue",
  "materials",
  "labor",
  "variableOverhead",
  "contribution",
  "fixedOverhead",
  "operatingProfit",
] as const;
export type FlexibleBudgetRowKey = (typeof flexibleBudgetRowKeys)[number];
export const overheadVarianceKinds = [
  "variableSpending",
  "variableEfficiency",
  "fixedSpending",
  "fixedVolume",
] as const;
export type OverheadVarianceKind = (typeof overheadVarianceKinds)[number];
export type FlexibleBudgetVerdict = "favourable" | "unfavourable" | "even";
export interface FlexibleBudgetVariance {
  readonly amount: string;
  readonly verdict: FlexibleBudgetVerdict;
}
export interface FlexibleBudgetRow {
  readonly key: FlexibleBudgetRowKey;
  readonly actual: string;
  /** At the actual volume. */
  readonly flexible: string;
  /** At the budget volume. */
  readonly static: string;
  /** Actual − flexible. */
  readonly flexibleVariance: FlexibleBudgetVariance;
  /** Flexible − static. */
  readonly volumeVariance: FlexibleBudgetVariance;
}
export interface FlexibleBudgetOverhead {
  /** Standard hours allowed for the actual volume, and budgeted hours for the budget volume. */
  readonly standardHours: string;
  readonly budgetHours: string;
  /** Budgeted fixed overhead per budgeted hour. */
  readonly fixedRate: string;
  readonly appliedVariable: string;
  readonly appliedFixed: string;
  readonly applied: string;
  readonly actual: string;
  /** Actual − applied overhead; the four variances add up to it. */
  readonly total: FlexibleBudgetVariance;
  readonly variances: readonly ({ readonly kind: OverheadVarianceKind } & FlexibleBudgetVariance)[];
}
export interface FlexibleBudgetFigures {
  readonly status: "result";
  readonly rows: readonly FlexibleBudgetRow[];
  readonly overhead: FlexibleBudgetOverhead;
}

const MICRO = 1_000_000n;
const CENT_DIVISOR = 10_000n;

/** A well-formed decimal string (at most six places) as an integer count of millionths. */
function micros(text: string): bigint {
  const [whole = "0", fraction = ""] = text.split(".");
  return BigInt(whole) * MICRO + BigInt(fraction.padEnd(6, "0"));
}

/** `numerator / denominator` as whole cents, rounded half away from zero. */
function roundedCents(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const units = (n * 2n + d) / (d * 2n);
  return negative ? -units : units;
}

/** An entered amount (two places at most) as whole cents. */
const cents = (amount: bigint) => amount / CENT_DIVISOR;

function money(total: bigint): string {
  const sign = total < 0n ? "-" : "";
  const size = total < 0n ? -total : total;
  return `${sign}${size / 100n}.${String(size % 100n).padStart(2, "0")}`;
}

/** Revenue, contribution and profit are better when larger; costs are better when smaller. */
function variance(amount: bigint, betterWhenLarger: boolean): FlexibleBudgetVariance {
  if (amount === 0n) return { amount: money(0n), verdict: "even" };
  const favourable = amount > 0n === betterWhenLarger;
  return { amount: money(amount), verdict: favourable ? "favourable" : "unfavourable" };
}

interface Cells {
  readonly actual: bigint;
  readonly flexible: bigint;
  readonly static: bigint;
}
const incomeRows: ReadonlySet<FlexibleBudgetRowKey> = new Set([
  "revenue",
  "contribution",
  "operatingProfit",
]);

function row(key: FlexibleBudgetRowKey, cells: Cells): FlexibleBudgetRow {
  const larger = incomeRows.has(key);
  return {
    key,
    actual: money(cells.actual),
    flexible: money(cells.flexible),
    static: money(cells.static),
    flexibleVariance: variance(cells.actual - cells.flexible, larger),
    volumeVariance: variance(cells.flexible - cells.static, larger),
  };
}

const combine = (a: Cells, b: Cells, sign: 1n | -1n): Cells => ({
  actual: a.actual + sign * b.actual,
  flexible: a.flexible + sign * b.flexible,
  static: a.static + sign * b.static,
});

type Micros = Readonly<Record<keyof FlexibleBudgetInputs, bigint>>;

/** Table 1: actual, flexible and static budgets with the flexible and volume variances. */
function budgetCells(m: Micros) {
  const perUnit = (actual: bigint, standard: bigint): Cells => ({
    actual,
    flexible: roundedCents(m.actualUnits * standard, MICRO * CENT_DIVISOR),
    static: roundedCents(m.budgetUnits * standard, MICRO * CENT_DIVISOR),
  });
  const hourly = m.standardHoursPerUnit * m.variableOverheadRate;
  const actualRevenue = roundedCents(m.actualUnits * m.actualPrice, MICRO * CENT_DIVISOR);
  const revenue = perUnit(actualRevenue, m.standardPrice);
  const materials = perUnit(cents(m.actualMaterial), m.standardMaterialPerUnit);
  const labor = perUnit(cents(m.actualLabor), m.standardLaborPerUnit);
  const variableOverhead: Cells = {
    actual: cents(m.actualVariableOverhead),
    flexible: roundedCents(m.actualUnits * hourly, MICRO * MICRO * CENT_DIVISOR),
    static: roundedCents(m.budgetUnits * hourly, MICRO * MICRO * CENT_DIVISOR),
  };
  const fixed = cents(m.fixedOverheadBudget);
  const fixedOverhead: Cells = {
    actual: cents(m.actualFixedOverhead),
    flexible: fixed,
    static: fixed,
  };
  const variable = combine(combine(materials, labor, 1n), variableOverhead, 1n);
  const contribution = combine(revenue, variable, -1n);
  const operatingProfit = combine(contribution, fixedOverhead, -1n);
  const cells = { revenue, materials, labor, variableOverhead };
  return { ...cells, contribution, fixedOverhead, operatingProfit };
}

/** Table 2: the four overhead variances from standard hours allowed (SH) and budget hours (BH). */
function overheadFigures(m: Micros, appliedVariable: bigint): FlexibleBudgetOverhead {
  const standardHours = m.actualUnits * m.standardHoursPerUnit;
  const budgetHours = m.budgetUnits * m.standardHoursPerUnit;
  const actualVariable = cents(m.actualVariableOverhead);
  const actualFixed = cents(m.actualFixedOverhead);
  const fixedBudget = cents(m.fixedOverheadBudget);
  const hourGap = m.actualHours * MICRO - standardHours;
  const efficiency = roundedCents(hourGap * m.variableOverheadRate, MICRO * MICRO * CENT_DIVISOR);
  const appliedFixed = roundedCents(
    standardHours * m.fixedOverheadBudget,
    budgetHours * CENT_DIVISOR,
  );
  const amounts: Record<OverheadVarianceKind, bigint> = {
    variableSpending: actualVariable - appliedVariable - efficiency,
    variableEfficiency: efficiency,
    fixedSpending: actualFixed - fixedBudget,
    fixedVolume: fixedBudget - appliedFixed,
  };
  const applied = appliedVariable + appliedFixed;
  const actual = actualVariable + actualFixed;
  return {
    standardHours: money(roundedCents(standardHours, MICRO * CENT_DIVISOR)),
    budgetHours: money(roundedCents(budgetHours, MICRO * CENT_DIVISOR)),
    fixedRate: money(
      roundedCents(m.fixedOverheadBudget * MICRO * MICRO, budgetHours * CENT_DIVISOR),
    ),
    appliedVariable: money(appliedVariable),
    appliedFixed: money(appliedFixed),
    applied: money(applied),
    actual: money(actual),
    total: variance(actual - applied, false),
    variances: overheadVarianceKinds.map((kind) => ({ kind, ...variance(amounts[kind], false) })),
  };
}

/** Both tables for inputs that already pass `flexibleBudgetIssues`. */
export function flexibleBudgetFigures(inputs: FlexibleBudgetInputs): FlexibleBudgetFigures {
  const m = Object.fromEntries(
    Object.entries(inputs).map(([key, value]) => [key, micros(value)]),
  ) as unknown as Micros;
  const cells = budgetCells(m);
  return {
    status: "result",
    rows: flexibleBudgetRowKeys.map((key) => row(key, cells[key])),
    overhead: overheadFigures(m, cells.variableOverhead.flexible),
  };
}

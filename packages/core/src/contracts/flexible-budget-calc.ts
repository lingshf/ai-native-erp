import type { FlexibleBudgetInputs } from "./flexible-budget.ts";

// FAMA-12 (D903): MA-5's two tables, computed exactly. Inputs become BigInt millionths; each base
// cell is one product rounded once, half away from zero, to cents. Totals, contribution, profit
// and every variance are then sums of cents, so each identity of the tables holds exactly. The
// same cells are also made unrounded, and every verdict is judged on those (AUDIT-07, D1157).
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
  /** Judged on the unrounded difference (D1157). */
  readonly verdict: FlexibleBudgetVerdict;
  /** True when the sign of `amount` differs from the verdict's (rounding moved it). */
  readonly roundingNote: boolean;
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
export function micros(text: string): bigint {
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

/**
 * How one product or entered amount becomes a cell. `shown` rounds each to cents (the tables);
 * `exact` keeps it unrounded in a common unit fine enough for every divisor, so a verdict and the
 * sign of a variance are decided on the true difference (AUDIT-07 MA5-1, D1157).
 */
interface Scale {
  /** `numerator / denominator` cents. */
  readonly product: (numerator: bigint, denominator: bigint) => bigint;
  /** An entered amount in millionths (two places at most). */
  readonly amount: (micros: bigint) => bigint;
}
const shown: Scale = { product: roundedCents, amount: (micros) => micros / CENT_DIVISOR };
/** Every divisor used below divides `MICRO² × CENT_DIVISOR × budgetHours`. */
function exactScale(budgetHours: bigint): Scale {
  const unit = MICRO * MICRO * CENT_DIVISOR * budgetHours;
  return {
    product: (numerator, denominator) => (numerator * unit) / denominator,
    amount: (micros) => micros * MICRO * MICRO * budgetHours,
  };
}

function money(total: bigint): string {
  const sign = total < 0n ? "-" : "";
  const size = total < 0n ? -total : total;
  return `${sign}${size / 100n}.${String(size % 100n).padStart(2, "0")}`;
}

const sign = (value: bigint) => (value > 0n ? 1 : value < 0n ? -1 : 0);

/**
 * Revenue, contribution and profit are better when larger; costs are better when smaller. The
 * verdict follows `exact`; `roundingNote` marks a shown amount whose sign disagrees with it.
 */
function variance(
  amount: bigint,
  exact: bigint,
  betterWhenLarger: boolean,
): FlexibleBudgetVariance {
  const roundingNote = sign(amount) !== sign(exact);
  if (exact === 0n) return { amount: money(amount), verdict: "even", roundingNote };
  const verdict = exact > 0n === betterWhenLarger ? "favourable" : "unfavourable";
  return { amount: money(amount), verdict, roundingNote };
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

function row(key: FlexibleBudgetRowKey, cells: Cells, exact: Cells): FlexibleBudgetRow {
  const larger = incomeRows.has(key);
  return {
    key,
    actual: money(cells.actual),
    flexible: money(cells.flexible),
    static: money(cells.static),
    flexibleVariance: variance(
      cells.actual - cells.flexible,
      exact.actual - exact.flexible,
      larger,
    ),
    volumeVariance: variance(cells.flexible - cells.static, exact.flexible - exact.static, larger),
  };
}

const combine = (a: Cells, b: Cells, sign: 1n | -1n): Cells => ({
  actual: a.actual + sign * b.actual,
  flexible: a.flexible + sign * b.flexible,
  static: a.static + sign * b.static,
});

type Micros = Readonly<Record<keyof FlexibleBudgetInputs, bigint>>;
type BudgetCells = Readonly<Record<FlexibleBudgetRowKey, Cells>>;

/** Table 1: actual, flexible and static budgets, each cell made by `scale`. */
function budgetCells(m: Micros, { product, amount }: Scale): BudgetCells {
  const perUnit = (actual: bigint, standard: bigint): Cells => ({
    actual,
    flexible: product(m.actualUnits * standard, MICRO * CENT_DIVISOR),
    static: product(m.budgetUnits * standard, MICRO * CENT_DIVISOR),
  });
  const hourly = m.standardHoursPerUnit * m.variableOverheadRate;
  const actualRevenue = product(m.actualUnits * m.actualPrice, MICRO * CENT_DIVISOR);
  const revenue = perUnit(actualRevenue, m.standardPrice);
  const materials = perUnit(amount(m.actualMaterial), m.standardMaterialPerUnit);
  const labor = perUnit(amount(m.actualLabor), m.standardLaborPerUnit);
  const variableOverhead: Cells = {
    actual: amount(m.actualVariableOverhead),
    flexible: product(m.actualUnits * hourly, MICRO * MICRO * CENT_DIVISOR),
    static: product(m.budgetUnits * hourly, MICRO * MICRO * CENT_DIVISOR),
  };
  const fixed = amount(m.fixedOverheadBudget);
  const fixedOverhead: Cells = {
    actual: amount(m.actualFixedOverhead),
    flexible: fixed,
    static: fixed,
  };
  const variable = combine(combine(materials, labor, 1n), variableOverhead, 1n);
  const contribution = combine(revenue, variable, -1n);
  const operatingProfit = combine(contribution, fixedOverhead, -1n);
  const cells = { revenue, materials, labor, variableOverhead };
  return { ...cells, contribution, fixedOverhead, operatingProfit };
}

const standardHoursOf = (m: Micros) => m.actualUnits * m.standardHoursPerUnit;
const budgetHoursOf = (m: Micros) => m.budgetUnits * m.standardHoursPerUnit;

interface OverheadAmounts {
  readonly appliedFixed: bigint;
  readonly applied: bigint;
  readonly actual: bigint;
  readonly variances: Readonly<Record<OverheadVarianceKind, bigint>>;
}

/**
 * Table 2 from standard hours allowed (SH) and budget hours (BH), made by `scale`. Spending is the
 * rest after efficiency, so with `exact` it is AVOH − AH × VOR.
 */
function overheadAmounts(
  m: Micros,
  { product, amount }: Scale,
  appliedVariable: bigint,
): OverheadAmounts {
  const standardHours = standardHoursOf(m);
  const actualVariable = amount(m.actualVariableOverhead);
  const actualFixed = amount(m.actualFixedOverhead);
  const fixedBudget = amount(m.fixedOverheadBudget);
  const hourGap = m.actualHours * MICRO - standardHours;
  const efficiency = product(hourGap * m.variableOverheadRate, MICRO * MICRO * CENT_DIVISOR);
  const appliedFixed = product(
    standardHours * m.fixedOverheadBudget,
    budgetHoursOf(m) * CENT_DIVISOR,
  );
  return {
    appliedFixed,
    applied: appliedVariable + appliedFixed,
    actual: actualVariable + actualFixed,
    variances: {
      variableSpending: actualVariable - appliedVariable - efficiency,
      variableEfficiency: efficiency,
      fixedSpending: actualFixed - fixedBudget,
      fixedVolume: fixedBudget - appliedFixed,
    },
  };
}

/** Table 2 as shown, each variance judged on its `exact` counterpart. */
function overheadFigures(
  m: Micros,
  appliedVariable: bigint,
  shownAmounts: OverheadAmounts,
  exact: OverheadAmounts,
): FlexibleBudgetOverhead {
  const { appliedFixed, applied, actual } = shownAmounts;
  const judged = (kind: OverheadVarianceKind) =>
    variance(shownAmounts.variances[kind], exact.variances[kind], false);
  return {
    standardHours: money(roundedCents(standardHoursOf(m), MICRO * CENT_DIVISOR)),
    budgetHours: money(roundedCents(budgetHoursOf(m), MICRO * CENT_DIVISOR)),
    fixedRate: money(
      roundedCents(m.fixedOverheadBudget * MICRO * MICRO, budgetHoursOf(m) * CENT_DIVISOR),
    ),
    appliedVariable: money(appliedVariable),
    appliedFixed: money(appliedFixed),
    applied: money(applied),
    actual: money(actual),
    total: variance(actual - applied, exact.actual - exact.applied, false),
    variances: overheadVarianceKinds.map((kind) => ({ kind, ...judged(kind) })),
  };
}

/** Both tables for inputs that already pass `flexibleBudgetIssues`. */
export function flexibleBudgetFigures(inputs: FlexibleBudgetInputs): FlexibleBudgetFigures {
  const m = Object.fromEntries(
    Object.entries(inputs).map(([key, value]) => [key, micros(value)]),
  ) as unknown as Micros;
  const unrounded = exactScale(budgetHoursOf(m));
  const cells = budgetCells(m, shown);
  const exact = budgetCells(m, unrounded);
  const appliedVariable = cells.variableOverhead.flexible;
  return {
    status: "result",
    rows: flexibleBudgetRowKeys.map((key) => row(key, cells[key], exact[key])),
    overhead: overheadFigures(
      m,
      appliedVariable,
      overheadAmounts(m, shown, appliedVariable),
      overheadAmounts(m, unrounded, exact.variableOverhead.flexible),
    ),
  };
}

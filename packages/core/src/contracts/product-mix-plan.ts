import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { ProductMixInputs, ProductMixProduct } from "./product-mix.ts";

// FAMA-24 (D993): MA-12's greedy plan. Money is in cents and hours in hundredths, both whole
// numbers, so every comparison and sum is exact; only the shown contribution per hour rounds.

/**
 * A well-formed amount of at most two places as a whole number of hundredths: an input, or a
 * shown figure, whose sign carries through ("-12.30" is -1230n).
 */
export function hundredths(value: string): bigint {
  const [integer = "0", fraction = ""] = value.split(".");
  return BigInt(integer + fraction.padEnd(2, "0"));
}
const shown = (units: bigint) => fixed(units, 2);

interface Row {
  /** Cents per unit; may be zero or negative. */
  readonly contribution: bigint;
  /** Hundredths of an hour per unit; always positive. */
  readonly hours: bigint;
  readonly demand: bigint;
}
const rowOf = (product: ProductMixProduct): Row => ({
  contribution: hundredths(product.unitPrice) - hundredths(product.unitVariableCost),
  hours: hundredths(product.resourcePerUnit),
  demand: BigInt(product.maxDemand),
});

/** Cents per hour of a row, rounded half away from zero for display. */
const perHour = (row: Row) => roundedUnits(row.contribution * 100n, row.hours);

/** Row indexes with a positive contribution, best first; equal keys keep their input order. */
function order(rows: readonly Row[], before: (a: Row, b: Row) => bigint): number[] {
  const indexes = rows.flatMap((row, index) => (row.contribution > 0n ? [index] : []));
  return indexes.sort((a, b) => {
    const difference = before(rows[b] as Row, rows[a] as Row);
    return difference > 0n ? 1 : difference < 0n ? -1 : a - b;
  });
}
/** Contribution per hour compared by cross-multiplying, never by dividing (D993). */
const byPerHour = (a: Row, b: Row) => a.contribution * b.hours - b.contribution * a.hours;
const byUnit = (a: Row, b: Row) => a.contribution - b.contribution;

interface Plan {
  /** Units of each row, in input order; zero for rows outside the order. */
  readonly quantities: readonly bigint[];
  readonly hoursUsed: bigint;
  readonly contribution: bigint;
}

/** Each row in turn takes min(demand, whole units the remaining hours allow). */
function allocate(rows: readonly Row[], sequence: readonly number[], capacity: bigint): Plan {
  const quantities = rows.map(() => 0n);
  let remaining = capacity;
  for (const index of sequence) {
    const row = rows[index] as Row;
    let quantity = remaining / row.hours;
    if (quantity > row.demand) quantity = row.demand;
    quantities[index] = quantity;
    remaining -= quantity * row.hours;
  }
  const contribution = rows.reduce(
    (sum, row, i) => sum + (quantities[i] ?? 0n) * row.contribution,
    0n,
  );
  return { quantities, hoursUsed: capacity - remaining, contribution };
}

export interface ProductMixProductShown {
  readonly label: string;
  readonly unitContribution: string;
  readonly contributionPerHour: string;
  /** Place in the order, from 1; null when the unit contribution is not positive. */
  readonly rank: number | null;
  readonly quantity: number;
  readonly hoursUsed: string;
  readonly contribution: string;
  readonly demandMet: boolean;
  /** The unit contribution is zero or less: never produced (D993). */
  readonly negativeMargin: boolean;
}
export interface ProductMixTotals {
  readonly hoursUsed: string;
  readonly idleHours: string;
  readonly contribution: string;
  readonly fixedCosts: string;
  readonly profit: string;
  /** The next product's contribution per hour: a continuous approximation, or null. */
  readonly nextContributionPerHour: string | null;
  /** What one more hour actually adds under the same algorithm; never negative. */
  readonly extraHourContribution: string;
}
export interface ProductMixByUnitContribution {
  readonly quantities: readonly number[];
  readonly contribution: string;
  readonly profit: string;
  /** This plan's profit less the contrast's; signed. */
  readonly difference: string;
}
/** The keys and their order are fixed by the task book (FAMA-24 `result`). */
export interface ProductMixFigures {
  readonly status: "value";
  readonly products: readonly ProductMixProductShown[];
  readonly totals: ProductMixTotals;
  readonly byUnitContribution: ProductMixByUnitContribution;
}

/** The first product in the order whose demand is not met, as its shown per-hour figure. */
function nextPerHour(rows: readonly Row[], sequence: readonly number[], plan: Plan) {
  const next = sequence.find(
    (index) => (plan.quantities[index] ?? 0n) < (rows[index] as Row).demand,
  );
  return next === undefined ? null : shown(perHour(rows[next] as Row));
}

/** Every figure of MA-12 as shown; products stay in input order and carry their rank. */
export function productMixFigures(inputs: ProductMixInputs): ProductMixFigures {
  const rows = inputs.products.map(rowOf);
  const capacity = hundredths(inputs.capacity);
  const fixedCosts = hundredths(inputs.fixedCosts);
  const sequence = order(rows, byPerHour);
  const plan = allocate(rows, sequence, capacity);
  // At the field's limit the extra hour is still added: it is internal and never validated.
  const extra = allocate(rows, sequence, capacity + 100n).contribution - plan.contribution;
  const contrast = allocate(rows, order(rows, byUnit), capacity);
  const profit = plan.contribution - fixedCosts;
  const contrastProfit = contrast.contribution - fixedCosts;
  return {
    status: "value",
    products: rows.map((row, index) => {
      const quantity = plan.quantities[index] ?? 0n;
      const rank = sequence.indexOf(index);
      return {
        label: (inputs.products[index] as ProductMixProduct).label,
        unitContribution: shown(row.contribution),
        contributionPerHour: shown(perHour(row)),
        rank: rank < 0 ? null : rank + 1,
        quantity: Number(quantity),
        hoursUsed: shown(quantity * row.hours),
        contribution: shown(quantity * row.contribution),
        demandMet: quantity === row.demand,
        negativeMargin: row.contribution <= 0n,
      };
    }),
    totals: {
      hoursUsed: shown(plan.hoursUsed),
      idleHours: shown(capacity - plan.hoursUsed),
      contribution: shown(plan.contribution),
      fixedCosts: shown(fixedCosts),
      profit: shown(profit),
      nextContributionPerHour: nextPerHour(rows, sequence, plan),
      extraHourContribution: shown(extra),
    },
    byUnitContribution: {
      quantities: contrast.quantities.map(Number),
      contribution: shown(contrast.contribution),
      profit: shown(contrastProfit),
      difference: shown(profit - contrastProfit),
    },
  };
}

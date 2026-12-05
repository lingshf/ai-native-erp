import type { ActivityCostingInputs } from "./activity-costing.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-15 (D923 ③): MA-7 computed exactly. Amounts are BigInt cents and quantities BigInt
// millionths; every derived value is a reduced fraction of cents, so both methods' allocations
// add up to the activity costs exactly. Each shown value is rounded once (exact-decimal.ts).

/** An exact amount of cents: numerator ÷ denominator, the denominator positive. */
export interface ExactCents {
  readonly numerator: bigint;
  readonly denominator: bigint;
}
export type ActivityCostingVerdict = "undercosted" | "overcosted" | "even";
export interface ActivityCostingNotApplicable {
  readonly status: "notApplicable";
  readonly reason: "zeroLaborHours";
}
export type ActivityCostingTraditional =
  | {
      readonly status: "value";
      readonly overhead: string;
      readonly unitOverhead: string;
      readonly unitCost: string;
      /** Activity-based unit cost − traditional unit cost. */
      readonly difference: string;
      readonly verdict: ActivityCostingVerdict;
    }
  | ActivityCostingNotApplicable;
export interface ActivityCostingProductResult {
  readonly name: string;
  readonly abcOverhead: string;
  readonly abcUnitOverhead: string;
  readonly abcUnitCost: string;
  readonly traditional: ActivityCostingTraditional;
}
/** Keys and their order are fixed by the task (FAMA-15 “解读范围”). */
export interface ActivityCostingFigures {
  readonly status: "value";
  readonly activities: readonly { readonly name: string; readonly rate: string }[];
  readonly traditionalRate:
    | { readonly status: "value"; readonly display: string }
    | ActivityCostingNotApplicable;
  readonly products: readonly ActivityCostingProductResult[];
}

const MICRO = 1_000_000n;
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
function exact(numerator: bigint, denominator = 1n): ExactCents {
  const divisor = gcd(numerator, denominator) || 1n;
  return { numerator: numerator / divisor, denominator: denominator / divisor };
}
const plus = (a: ExactCents, b: ExactCents) =>
  exact(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);
const times = (a: ExactCents, factor: bigint, divisor: bigint) =>
  exact(a.numerator * factor, a.denominator * divisor);
const minus = (a: ExactCents, b: ExactCents) => plus(a, exact(-b.numerator, b.denominator));
const shown = ({ numerator, denominator }: ExactCents) =>
  fixed(roundedUnits(numerator, denominator), 2);
const total = (values: readonly ExactCents[]) => values.reduce(plus, exact(0n));

/** A well-formed decimal string as an integer count of 10^-places units. */
function units(text: string, places: number): bigint {
  const [whole = "0", fraction = ""] = text.split(".");
  return BigInt(whole) * 10n ** BigInt(places) + BigInt(fraction.padEnd(places, "0") || 0);
}
const cents = (text: string) => units(text, 2);
const micros = (text: string) => units(text, 6);
const sumOf = (values: readonly bigint[]) => values.reduce((sum, value) => sum + value, 0n);

const notApplicable: ActivityCostingNotApplicable = {
  status: "notApplicable",
  reason: "zeroLaborHours",
};

/** Each product's overhead under both methods; traditional is undefined with no labour hours. */
function allocations({ products, activities }: ActivityCostingInputs) {
  const costs = activities.map(({ cost }) => cents(cost));
  const driverTotals = activities.map(({ usage }) => sumOf(usage.map(micros)));
  const abc = products.map((_product, at) =>
    total(activities.map(({ usage }, a) => exact(costs[a]! * micros(usage[at]!), driverTotals[a]))),
  );
  const hours = products.map(({ laborHours }) => micros(laborHours));
  const totalHours = sumOf(hours);
  const traditional =
    totalHours > 0n ? hours.map((labor) => exact(sumOf(costs) * labor, totalHours)) : undefined;
  return { costs, driverTotals, abc, traditional, totalHours };
}

const verdictOf = (difference: ExactCents): ActivityCostingVerdict =>
  difference.numerator > 0n ? "undercosted" : difference.numerator < 0n ? "overcosted" : "even";

/** One product's row; `abcUnitCost` is passed in so it is computed once. */
function traditionalRow(
  overhead: ExactCents | undefined,
  output: bigint,
  direct: ExactCents,
  abcUnitCost: ExactCents,
): ActivityCostingTraditional {
  if (!overhead) return notApplicable;
  const unitOverhead = times(overhead, MICRO, output);
  const unitCost = plus(direct, unitOverhead);
  const difference = minus(abcUnitCost, unitCost);
  return {
    status: "value",
    overhead: shown(overhead),
    unitOverhead: shown(unitOverhead),
    unitCost: shown(unitCost),
    difference: shown(difference),
    verdict: verdictOf(difference),
  };
}

/** MA-7's rates and the two methods' unit costs; the inputs have passed every rule. */
export function activityCostingFigures(inputs: ActivityCostingInputs): ActivityCostingFigures {
  const { costs, driverTotals, abc, traditional, totalHours } = allocations(inputs);
  return {
    status: "value",
    activities: inputs.activities.map(({ name }, a) => ({
      name: name.trim(),
      rate: shown(exact(costs[a]! * MICRO, driverTotals[a])),
    })),
    traditionalRate:
      totalHours > 0n
        ? { status: "value", display: shown(exact(sumOf(costs) * MICRO, totalHours)) }
        : notApplicable,
    products: inputs.products.map(({ name, units: produced, unitDirectCost }, at) => {
      const output = micros(produced);
      const direct = exact(cents(unitDirectCost));
      const abcUnitOverhead = times(abc[at]!, MICRO, output);
      const abcUnitCost = plus(direct, abcUnitOverhead);
      return {
        name: name.trim(),
        abcOverhead: shown(abc[at]!),
        abcUnitOverhead: shown(abcUnitOverhead),
        abcUnitCost: shown(abcUnitCost),
        traditional: traditionalRow(traditional?.[at], output, direct, abcUnitCost),
      };
    }),
  };
}

/**
 * The exact layer's totals: the activity costs and each method's allocations, which equal them
 * (traditional only with labour hours). `cost` is also shown, rounded once, under the tables.
 */
export function activityCostingTotals(inputs: ActivityCostingInputs) {
  const { costs, abc, traditional } = allocations(inputs);
  const cost = exact(sumOf(costs));
  return {
    cost: shown(cost),
    exact: { cost, abc: total(abc), traditional: traditional && total(traditional) },
  };
}

export interface ActivityCostingExtremes {
  readonly undercosted: number | undefined;
  readonly overcosted: number | undefined;
}

/** The first row with `verdict` whose difference lies furthest from zero, if any. */
function furthest(differences: readonly ExactCents[], verdict: "undercosted" | "overcosted") {
  // Undercosted differences are positive, overcosted negative; denominators are positive.
  const sign = verdict === "undercosted" ? 1n : -1n;
  let best: ExactCents | undefined;
  let row: number | undefined;
  differences.forEach((difference, at) => {
    if (verdictOf(difference) !== verdict) return;
    const further =
      !best ||
      sign * (difference.numerator * best.denominator - best.numerator * difference.denominator) >
        0n;
    if (further) [best, row] = [difference, at];
  });
  return row;
}

/**
 * The rows (from 0) of the most undercosted and the most overcosted product by the exact unit-cost
 * difference that also gives each verdict, so a product shown 0.00 still counts and an even one is
 * never chosen; the first row wins a tie (D933 ⑧). Neither without labour hours.
 */
export function activityCostingExtremes(inputs: ActivityCostingInputs): ActivityCostingExtremes {
  const { abc, traditional } = allocations(inputs);
  if (!traditional) return { undercosted: undefined, overcosted: undefined };
  // ABC − traditional unit cost: the direct cost is the same under both and cancels.
  const differences = inputs.products.map(({ units: produced }, at) =>
    times(minus(abc[at]!, traditional[at]!), MICRO, micros(produced)),
  );
  return {
    undercosted: furthest(differences, "undercosted"),
    overcosted: furthest(differences, "overcosted"),
  };
}

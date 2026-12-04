import {
  discounted,
  npvNumerator,
  roundedUnits,
  fixed,
  type ExactRate,
} from "./capital-budgeting-exact.ts";

// FAMA-13 (D904 ③): the internal rate of return has three outcomes and is never a stand-in zero.
// Only a series (−investment, CF₁..CFₙ) that changes sign exactly once has one root in (−100%, ∞);
// it is found by bisection on [−99%, 1,000%] using the exact sign of the net present value.
export type CapitalBudgetIrrReason = "noSignChange" | "multipleSignChanges" | "outOfRange";
export type CapitalBudgetIrr =
  | { readonly status: "value" /** A percentage with two places. */; readonly rate: string }
  | { readonly status: "notApplicable"; readonly reason: CapitalBudgetIrrReason };

/** Rates are whole units of 10⁻¹⁰, so the bisection runs on integers. */
const RATE_UNIT = 10_000_000_000n;
const LOWEST = -9_900_000_000n; // −99%
const HIGHEST = 100_000_000_000n; // 1,000%
/** Stop once the interval is narrower than 10⁻⁸ (D904 ③). */
const WIDTH = 100n;
/** One hundredth of a percent is 10⁻⁴, that is 10⁶ rate units. */
const UNITS_PER_SHOWN = 1_000_000n;
const HALF_SHOWN = UNITS_PER_SHOWN / 2n;

/** Sign changes of the series, ignoring zeros. */
function signChanges(series: readonly bigint[]): number {
  const signs = series.filter((value) => value !== 0n).map((value) => value > 0n);
  return signs.slice(1).filter((positive, index) => positive !== signs[index]).length;
}

function npvSign(investment: bigint, flows: readonly bigint[], units: bigint): -1 | 0 | 1 {
  const rate: ExactRate = { numerator: units, denominator: RATE_UNIT };
  const value = npvNumerator(investment, discounted(flows, rate));
  return value === 0n ? 0 : value > 0n ? 1 : -1;
}

/** The root in rate units, or undefined when both ends of the interval share a sign. */
function bisect(investment: bigint, flows: readonly bigint[]): bigint | undefined {
  let low = LOWEST;
  let high = HIGHEST;
  const lowSign = npvSign(investment, flows, low);
  const highSign = npvSign(investment, flows, high);
  if (lowSign === 0) return low;
  if (highSign === 0) return high;
  if (lowSign === highSign) return undefined;
  while (high - low >= WIDTH) {
    const middle = (low + high) / 2n;
    const sign = npvSign(investment, flows, middle);
    if (sign === 0) return middle;
    if (sign === lowSign) low = middle;
    else high = middle;
  }
  return (low + high) / 2n;
}

/**
 * Whether the exact root rounds above a rate point (in rate units): below the root the net present
 * value keeps the sign it has at −99%, and a root exactly on a half point rounds away from zero.
 */
function roundsAbove(investment: bigint, flows: readonly bigint[], point: bigint): boolean {
  const sign = npvSign(investment, flows, point);
  if (sign === 0) return point > 0n;
  return sign === npvSign(investment, flows, LOWEST);
}

/**
 * The root in hundredths of a percent. The bisection only brackets the root, so each half point
 * next to its rounded value is settled by the exact sign rather than by a smaller tolerance.
 */
function shownRate(investment: bigint, flows: readonly bigint[], root: bigint): bigint {
  const above = (point: bigint) => roundsAbove(investment, flows, point);
  let shown = roundedUnits(root, UNITS_PER_SHOWN);
  while (!above(shown * UNITS_PER_SHOWN - HALF_SHOWN)) shown -= 1n;
  while (above(shown * UNITS_PER_SHOWN + HALF_SHOWN)) shown += 1n;
  return shown;
}

/** The rate for an investment and its yearly flows, all in cents. */
export function internalRateOfReturn(
  investment: bigint,
  flows: readonly bigint[],
): CapitalBudgetIrr {
  const changes = signChanges([-investment, ...flows]);
  if (changes !== 1)
    return {
      status: "notApplicable",
      reason: changes === 0 ? "noSignChange" : "multipleSignChanges",
    };
  const root = bisect(investment, flows);
  if (root === undefined) return { status: "notApplicable", reason: "outOfRange" };
  return { status: "value", rate: fixed(shownRate(investment, flows, root), 2) };
}

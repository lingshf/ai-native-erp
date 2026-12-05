import { discounted, npvNumerator, type ExactRate } from "./capital-budgeting-exact.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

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

/** The bracketed root in rate units; `exact` when the net present value is zero there. */
type Root = { readonly units: bigint; readonly exact: boolean };

/** The root, or undefined when both ends of the interval share a sign. */
function bisect(investment: bigint, flows: readonly bigint[]): Root | undefined {
  let low = LOWEST;
  let high = HIGHEST;
  const lowSign = npvSign(investment, flows, low);
  const highSign = npvSign(investment, flows, high);
  if (lowSign === 0) return { units: low, exact: true };
  if (highSign === 0) return { units: high, exact: true };
  if (lowSign === highSign) return undefined;
  while (high - low >= WIDTH) {
    const middle = (low + high) / 2n;
    const sign = npvSign(investment, flows, middle);
    if (sign === 0) return { units: middle, exact: true };
    if (sign === lowSign) low = middle;
    else high = middle;
  }
  return { units: (low + high) / 2n, exact: false };
}

/**
 * Whether the exact root rounds above a half point (in rate units). The series starts with
 * −investment and changes sign once, so the net present value is positive below the root and
 * negative above it; a root exactly on the half point rounds away from zero.
 */
function roundsAbove(investment: bigint, flows: readonly bigint[], point: bigint): boolean {
  const sign = npvSign(investment, flows, point);
  return sign === 0 ? point > 0n : sign > 0;
}

/**
 * The root in hundredths of a percent. An exact root is rounded directly. Otherwise the bracket is
 * narrower than 10⁻⁸ and a shown step is 10⁻⁴, so the exact root lies within one step of the
 * bracket's rounded value: only the two half points next to it are settled by the exact sign.
 */
function shownRate(investment: bigint, flows: readonly bigint[], root: Root): bigint {
  const shown = roundedUnits(root.units, UNITS_PER_SHOWN);
  if (root.exact) return shown;
  const above = (point: bigint) => roundsAbove(investment, flows, point);
  if (!above(shown * UNITS_PER_SHOWN - HALF_SHOWN)) return shown - 1n;
  if (above(shown * UNITS_PER_SHOWN + HALF_SHOWN)) return shown + 1n;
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

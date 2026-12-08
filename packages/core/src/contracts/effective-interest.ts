// FAMA-33 (D1054, D1055): the effective interest method on exact rationals, kept apart from FA-15's
// page so the later financial-instrument slices (FIN-2, FIN-4, FIN-5) reuse it. Amounts are whole
// cents; a rate r is k / 10^18 per period, so 1 + r = (10^18 + k) / 10^18 and every present value
// is an exact fraction of cents. Nothing here uses floating point (D11).

/** The rate's denominator: r = k / RATE_SCALE, 0 ≤ k ≤ RATE_SCALE (0 % to 100 % a period). */
export const RATE_SCALE = 10n ** 18n;

/**
 * A well-formed amount or percentage of at most two places as whole hundredths, keeping its sign.
 * The financial-instrument slices' one parser (FIN-1 onwards); other pages keep their own (D1044).
 */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

/** An exact fraction of cents; the denominator is always above zero. */
export interface CentsFraction {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** A bond-like stream: the same coupon at the end of each period and the face value with the last. */
export interface CashFlows {
  readonly coupon: bigint;
  readonly face: bigint;
  readonly periods: number;
}

/** One period back: (coupon + value) / (1 + r), exact. */
function discounted(value: CentsFraction, coupon: bigint, rate: bigint): CentsFraction {
  return {
    numerator: RATE_SCALE * (coupon * value.denominator + value.numerator),
    denominator: value.denominator * (RATE_SCALE + rate),
  };
}

/**
 * `values[j]` is the exact value at rate k / 10^18 with j periods left, j = 0..periods: the face
 * value at maturity, then (coupon + values[j − 1]) / (1 + r).
 */
export function remainingValues({ coupon, face, periods }: CashFlows, rate: bigint) {
  const values: CentsFraction[] = [{ numerator: face, denominator: 1n }];
  for (let j = 1; j <= periods; j += 1)
    values.push(discounted(values[j - 1] as CentsFraction, coupon, rate));
  return values;
}

/** The present value of every cash flow at rate k / 10^18. */
export function presentValue(flows: CashFlows, rate: bigint): CentsFraction {
  let value: CentsFraction = { numerator: flows.face, denominator: 1n };
  for (let j = 1; j <= flows.periods; j += 1) value = discounted(value, flows.coupon, rate);
  return value;
}

/** Whether an exact value is at least a whole number of cents. */
export const atLeast = ({ numerator, denominator }: CentsFraction, cents: bigint) =>
  numerator >= cents * denominator;

/** The cash flows' sum, undiscounted: the present value at a zero rate. */
export const undiscountedSum = ({ coupon, face, periods }: CashFlows) =>
  coupon * BigInt(periods) + face;

export type EffectiveRateRefusal = "rate_below_zero" | "rate_above_limit";

/**
 * Why no rate in 0 %–100 % a period prices the stream at `amount`: above the undiscounted sum the
 * rate would be negative; below the value at 100 % a period it would exceed the limit. Checked in
 * that order; the two never hold together.
 */
export function effectiveRateRefusal(
  flows: CashFlows,
  amount: bigint,
): EffectiveRateRefusal | undefined {
  if (amount > undiscountedSum(flows)) return "rate_below_zero";
  const atLimit = presentValue(flows, RATE_SCALE);
  return atLimit.numerator > amount * atLimit.denominator ? "rate_above_limit" : undefined;
}

/**
 * The largest k in 0..10^18 with PV(k / 10^18) ≥ amount: k = 10^18 when the value at 100 % equals
 * the amount, otherwise by bisection (at most 60 comparisons). The present value falls as the rate
 * rises, so k is truncated and PV(k) ≥ amount. Call it only when `effectiveRateRefusal` is undefined.
 */
export function effectiveRate(flows: CashFlows, amount: bigint): bigint {
  if (atLeast(presentValue(flows, RATE_SCALE), amount)) return RATE_SCALE;
  let low = 0n;
  let high = RATE_SCALE;
  while (high - low > 1n) {
    const middle = (low + high) / 2n;
    if (atLeast(presentValue(flows, middle), amount)) low = middle;
    else high = middle;
  }
  return low;
}

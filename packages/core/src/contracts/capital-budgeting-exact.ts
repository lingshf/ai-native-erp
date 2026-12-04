// FAMA-13 (D904 ①): the exact layer of MA-6. Amounts are BigInt cents and a rate is the exact
// fraction numerator ÷ denominator, so every present value shares the common denominator
// (denominator + numerator)ⁿ and sums, comparisons and signs are exact. Nothing is rounded here
// except by `roundedUnits`, which the display layer calls once per shown value.

/** A rate r = numerator ÷ denominator, with a positive denominator and r > −1. */
export interface ExactRate {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** Present values over one common denominator: value_t = numerators[t − 1] ÷ denominator. */
export interface Discounted {
  readonly numerators: readonly bigint[];
  readonly denominator: bigint;
}

/** A decimal string with an optional sign as an integer count of 10^-places units. */
export function scaled(text: string, places: number): bigint {
  const negative = text.startsWith("-");
  const [whole = "0", fraction = ""] = text.replace(/^-/u, "").split(".");
  const units = BigInt(whole) * 10n ** BigInt(places) + BigInt(fraction.padEnd(places, "0") || 0);
  return negative ? -units : units;
}

/** A percentage with any number of places as an exact rate: 17.225 → 17225 ÷ 100000. */
export function percentRate(percent: string): ExactRate {
  const places = percent.split(".")[1]?.length ?? 0;
  return { numerator: scaled(percent, places), denominator: 100n * 10n ** BigInt(places) };
}

/**
 * Each flow (cents, from year 1) discounted at the rate: flow_t × denominatorᵗ ÷ growthᵗ with
 * growth = denominator + numerator, over the common denominator growthⁿ.
 */
export function discounted(flows: readonly bigint[], rate: ExactRate): Discounted {
  const growth = rate.denominator + rate.numerator;
  const years = flows.length;
  return {
    numerators: flows.map(
      (flow, index) =>
        flow * rate.denominator ** BigInt(index + 1) * growth ** BigInt(years - index - 1),
    ),
    denominator: growth ** BigInt(years),
  };
}

export const sum = (values: readonly bigint[]) =>
  values.reduce((total, value) => total + value, 0n);

/** The net present value in cents as numerator ÷ the common denominator. */
export function npvNumerator(investment: bigint, present: Discounted): bigint {
  return sum(present.numerators) - investment * present.denominator;
}

/** `numerator / denominator` as a whole number of units, rounded half away from zero. */
export function roundedUnits(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const units = (n * 2n + d) / (d * 2n);
  return negative ? -units : units;
}

/** Whole units of 10^-places as a decimal string; zero never shows a minus sign. */
export function fixed(units: bigint, places: number): string {
  const sign = units < 0n ? "-" : "";
  const size = units < 0n ? -units : units;
  const scale = 10n ** BigInt(places);
  const fraction = String(size % scale).padStart(places, "0");
  return `${sign}${size / scale}${places ? `.${fraction}` : ""}`;
}

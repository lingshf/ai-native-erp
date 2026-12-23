// FAMA-87 (D1332 ④): MA-40's exact numbers. Every value of the calculation is a fraction of two
// BigInts in yuan (whole units for the volume), so the annuity factor's denominator of up to about
// 10^47 never meets a float. Only what -calc.ts needs; MA-6's capital-budgeting-exact.ts is not
// imported, so this route adds no shared chunk (D1328).

/** numerator ÷ denominator, reduced, with a positive denominator. */
export interface Exact {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
const size = (value: bigint) => (value < 0n ? -value : value);

export function exact(numerator: bigint, denominator = 1n): Exact {
  const sign = denominator < 0n ? -1n : 1n;
  const common = gcd(size(numerator), size(denominator)) || 1n;
  return { numerator: (sign * numerator) / common, denominator: (sign * denominator) / common };
}

export const plus = (a: Exact, b: Exact) =>
  exact(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator);
export const minus = (a: Exact, b: Exact) =>
  exact(a.numerator * b.denominator - b.numerator * a.denominator, a.denominator * b.denominator);
export const times = (a: Exact, b: Exact) =>
  exact(a.numerator * b.numerator, a.denominator * b.denominator);
export const over = (a: Exact, b: Exact) =>
  exact(a.numerator * b.denominator, a.denominator * b.numerator);

/** −1, 0 or 1 as a is below, equal to or above b. */
export function compare(a: Exact, b: Exact): number {
  const difference = a.numerator * b.denominator - b.numerator * a.denominator;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}
export const magnitude = (value: Exact) => exact(size(value.numerator), value.denominator);

import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-17 (D937 ⑦): the exact layer of MA-8. Every figure is a fraction of two BigInts and is
// rounded once, only when it is shown (D904 ①).

/** An exact rational number; the denominator is always positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));

function ratio(n: bigint, d: bigint): Ratio {
  const sign = d < 0n ? -1n : 1n;
  const divisor = gcd(n, d) || 1n;
  return { n: (sign * n) / divisor, d: (sign * d) / divisor };
}

export const ZERO: Ratio = { n: 0n, d: 1n };
export const ONE: Ratio = { n: 1n, d: 1n };

/** A well-formed unsigned decimal string, exactly. */
export function decimal(value: string): Ratio {
  const [integer = "0", fraction = ""] = value.split(".");
  return ratio(BigInt(integer + fraction), 10n ** BigInt(fraction.length));
}

export const add = (a: Ratio, b: Ratio) => ratio(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Ratio, b: Ratio) => ratio(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Ratio, b: Ratio) => ratio(a.n * b.n, a.d * b.d);
/** Callers check the divisor first; dividing by zero is a programming error. */
export function div(a: Ratio, b: Ratio): Ratio {
  if (b.n === 0n) throw new RangeError("division by zero");
  return ratio(a.n * b.d, a.d * b.n);
}
export const isZero = (a: Ratio) => a.n === 0n;
/** Negative, zero or positive as `a` is less than, equal to or more than `b`. */
export const compare = (a: Ratio, b: Ratio) => {
  const difference = a.n * b.d - b.n * a.d;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
};
export const sum = (...values: Ratio[]) => values.reduce(add, ZERO);

/** Money and unit costs: two places, rounded half away from zero, no separators. */
export const money = (a: Ratio) => fixed(roundedUnits(a.n * 100n, a.d), 2);

/** Units and equivalent units: up to six places, trailing zeros dropped ("1020", "12.5"). */
export function units(a: Ratio): string {
  const shown = fixed(roundedUnits(a.n * 1_000_000n, a.d), 6);
  return shown.replace(/0+$/u, "").replace(/\.$/u, "");
}

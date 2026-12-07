// FAMA-14 (D926 ①): the one rounding step of the exact layers (MA-6 since D904 ①, FA-5), in a
// module of its own so a route that rounds pulls in nothing else of MA-6.

/** `numerator / denominator` as a whole number of units, rounded half away from zero. */
export function roundedUnits(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const units = (n * 2n + d) / (d * 2n);
  return negative ? -units : units;
}

/** A well-formed non-negative amount of at most two places as a whole number of cents. */
export function centsOf(value: string): bigint {
  const [integer = "0", fraction = ""] = value.split(".");
  return BigInt(integer + fraction.padEnd(2, "0"));
}

/** Whole units of 10^-places as a decimal string; zero never shows a minus sign. */
export function fixed(units: bigint, places: number): string {
  const sign = units < 0n ? "-" : "";
  const size = units < 0n ? -units : units;
  const scale = 10n ** BigInt(places);
  const fraction = String(size % scale).padStart(places, "0");
  return `${sign}${size / scale}${places ? `.${fraction}` : ""}`;
}

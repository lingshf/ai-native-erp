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

/** Whole units of 10^-places as a decimal string; zero never shows a minus sign. */
export function fixed(units: bigint, places: number): string {
  const sign = units < 0n ? "-" : "";
  const size = units < 0n ? -units : units;
  const scale = 10n ** BigInt(places);
  const fraction = String(size % scale).padStart(places, "0");
  return `${sign}${size / scale}${places ? `.${fraction}` : ""}`;
}

/** A string `fixed` wrote, back to its whole units: "-12.30" is -1230n. Never through Number. */
export function fixedUnits(text: string): bigint {
  return BigInt(text.replace(".", ""));
}

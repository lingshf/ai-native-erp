import type { Language } from "../ui/index.ts";

const MICROS_PER_UNIT = 1_000_000n;
const MICRO_DIGITS = 6;
const abs = (value: bigint) => (value < 0n ? -value : value);

/**
 * A signed fixed-point integer with `digits` fraction digits, integer part grouped by language.
 * Stays in BigInt, so a value past the safe-integer range still formats exactly.
 */
function formatFixed(value: bigint, digits: number, language: Language, trim: boolean): string {
  const unit = 10n ** BigInt(digits);
  const magnitude = abs(value);
  const padded = digits ? String(magnitude % unit).padStart(digits, "0") : "";
  const fraction = trim ? padded.replace(/0+$/u, "") : padded;
  const whole = new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(
    magnitude / unit,
  );
  return `${value < 0n ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

/** Integer micros as a decimal: up to 6 fraction digits, trailing zeros dropped. */
export function formatMicros(micros: number, language: Language): string {
  return formatFixed(BigInt(micros), MICRO_DIGITS, language, true);
}

/**
 * value ÷ quantity per unit, rounded half away from zero to the company scale; "—" for no stock.
 * Safe inputs can still give an unsafe unit cost (1 micro for 10^10 minor), so it is never a number.
 */
export function formatAverageCost(
  valueMinor: number,
  quantityMicros: number,
  language: Language,
  scale: number,
): string {
  if (quantityMicros === 0) return "—";
  const numerator = BigInt(valueMinor) * MICROS_PER_UNIT;
  const denominator = BigInt(quantityMicros);
  const negative = numerator < 0n !== denominator < 0n;
  const [top, bottom] = [abs(numerator), abs(denominator)];
  const rounded = (top * 2n + bottom) / (bottom * 2n);
  return formatFixed(negative ? -rounded : rounded, scale, language, false);
}

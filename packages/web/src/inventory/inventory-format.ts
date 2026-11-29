import type { Language } from "../ui/index.ts";
import { formatDecimal } from "../decimal-format.ts";
import { formatMinor } from "../reports-data.ts";

const MICROS_PER_UNIT = 1_000_000n;
const MICRO_DIGITS = 6;

/** Integer micros as a decimal: up to 6 fraction digits, trailing zeros dropped, grouped by language. */
export function formatMicros(micros: number, language: Language): string {
  const value = BigInt(micros);
  const magnitude = value < 0n ? -value : value;
  const fraction = String(magnitude % MICROS_PER_UNIT)
    .padStart(MICRO_DIGITS, "0")
    .replace(/0+$/u, "");
  const decimal = `${magnitude / MICROS_PER_UNIT}${fraction ? `.${fraction}` : ""}`;
  return `${value < 0n ? "-" : ""}${formatDecimal(decimal, language)}`;
}

/** value ÷ quantity per unit, rounded half away from zero to the company scale; "—" for no stock. */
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
  return formatMinor(Number(negative ? -rounded : rounded), language, scale);
}

const abs = (value: bigint) => (value < 0n ? -value : value);

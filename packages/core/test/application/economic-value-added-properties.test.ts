// FAMA-57 (D1213) AC 1–2: over 20,000 seeded random inputs (seed 57) the page's figures equal an
// independent exact-fraction oracle written from the task book's formulas, and the claims follow
// the exact EVA and NI — both checked on one computation per input. The unrounded theory (EVA*,
// ROIC*) meets its identity exactly and stays within 0.01 of the product's EVA; h pins EVA* = 0.
import type { EconomicValueAddedInput } from "@erp/core/application";
import { economicValueAddedRanges } from "@erp/core/contracts/economic-value-added";
import { ma24Contrasts } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/economic-value-added.ts";
import { seededGenerator } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Field = keyof EconomicValueAddedInput;
type Units = Record<Field, bigint>;
const fields = Object.keys(economicValueAddedRanges) as Field[];
const RUNS = 20_000;
const WHOLE = 10_000n;

/** n / d rounded half away from zero, d > 0; written apart from exact-decimal.ts. */
function nearest(n: bigint, d: bigint): bigint {
  const magnitude = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -magnitude : magnitude;
}
const signed = (units: bigint): string =>
  units < 0n ? `-${signed(-units)}` : `${units / 100n}.${String(units % 100n).padStart(2, "0")}`;
const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** A field in its range: often small, so the rounding cents are reached, sometimes the bounds. */
function randomField(next: Next, field: Field): bigint {
  const [low, high] = economicValueAddedRanges[field];
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  return low + next(min(high - low, scale) + 1n);
}

/** A valid input: construction lowered below E + D, which is at least 0.01. */
function randomInput(next: Next): EconomicValueAddedInput {
  const v = Object.fromEntries(fields.map((field) => [field, randomField(next, field)])) as Units;
  if (v.equity + v.debt === 0n) v.equity = 1n;
  if (v.construction >= v.equity + v.debt) v.construction = next(v.equity + v.debt);
  return Object.fromEntries(fields.map((field) => [field, signed(v[field])])) as never;
}

/** "12.3", "-5" or "0.01" in 0.01 units. */
function hundredths(text: string): bigint {
  const [whole, part = ""] = text.replace("-", "").split(".");
  const units = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
  return text.startsWith("-") ? -units : units;
}
const unitsOf = (input: EconomicValueAddedInput) =>
  Object.fromEntries(fields.map((f) => [f, hundredths(input[f])])) as Units;

/** The task book's formulas in 0.01 units, one rational each (D1213 ②). */
function oracle(input: EconomicValueAddedInput) {
  const v = unitsOf(input);
  const adjustment = nearest((v.interest + v.rdAdjust) * (WHOLE - v.taxRate), WHOLE);
  const nopat = v.netProfit + adjustment;
  const capital = v.equity + v.debt - v.construction;
  const charge = nearest(capital * v.costRate, WHOLE);
  const eva = nopat - charge;
  const roic = nearest(nopat * WHOLE, capital);
  return {
    adjustment: signed(adjustment),
    nopat: signed(nopat),
    capital: signed(capital),
    charge: signed(charge),
    eva: signed(eva),
    roic: roic > 999_999n || roic < -999_999n ? null : signed(roic),
    claims: {
      value: eva > 0n ? "created" : eva === 0n ? "breakEven" : "destroyed",
      profit: v.netProfit > 0n ? "profitable" : "notProfitable",
    },
  };
}

/** An exact fraction n / d with d > 0. */
type Fraction = { n: bigint; d: bigint };
const fraction = (n: bigint, d = 1n): Fraction => ({ n, d });
const minus = (a: Fraction, b: Fraction) => fraction(a.n * b.d - b.n * a.d, a.d * b.d);
const times = (a: Fraction, b: Fraction) => fraction(a.n * b.n, a.d * b.d);
const same = (a: Fraction, b: Fraction) => a.n * b.d === b.n * a.d;

/**
 * The theory behind the product (task book "口径"), in 0.01 units and with nothing rounded:
 * adj* = (I + R)(1 − T), NOPAT* = NI + adj*, ROIC* = NOPAT* ÷ capital and EVA* = NOPAT* − capital × W.
 */
function theory(input: EconomicValueAddedInput) {
  const v = unitsOf(input);
  const capital = fraction(v.equity + v.debt - v.construction);
  const rate = fraction(v.costRate, WHOLE);
  const nopat = fraction(
    v.netProfit * WHOLE + (v.interest + v.rdAdjust) * (WHOLE - v.taxRate),
    WHOLE,
  );
  return {
    capital,
    rate,
    roic: fraction(nopat.n, nopat.d * capital.n),
    eva: minus(nopat, times(capital, rate)),
  };
}

const next = seededGenerator(57);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

describe("MA-24 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims from the exact EVA and NI", () => {
    inputs.forEach((input, index) => {
      expect(figuresOf(input), `input #${index} ${JSON.stringify(input)}`).toMatchObject(
        oracle(input),
      );
    });
  });

  it("each input: EVA* = (ROIC* − W) × capital exactly, and |EVA − EVA*| ≤ 0.01", () => {
    inputs.forEach((input, index) => {
      const at = `input #${index} ${JSON.stringify(input)}`;
      const { capital, rate, roic, eva } = theory(input);
      expect(same(eva, times(minus(roic, rate), capital)), at).toBe(true);
      const gap = minus(fraction(hundredths(figuresOf(input).eva)), eva);
      expect((gap.n < 0n ? -gap.n : gap.n) <= gap.d, at).toBe(true);
    });
  });

  it("h: EVA* is exactly 0 and the product's EVA is 0.00", () => {
    const { inputs: h } = ma24Contrasts.halfCents;
    expect(same(theory(h).eva, fraction(0n))).toBe(true);
    expect(figuresOf(h).eva).toBe("0.00");
  });
});

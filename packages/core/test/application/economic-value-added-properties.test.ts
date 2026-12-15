// FAMA-57 (D1213) AC 1–2: over 20,000 seeded random inputs (seed 57) the page's figures equal an
// independent exact-fraction oracle written from the task book's formulas, and the claims follow
// the exact EVA and NI — both checked on one computation per input.
import type { EconomicValueAddedInput } from "@erp/core/application";
import { economicValueAddedRanges } from "@erp/core/contracts/economic-value-added";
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

/** The task book's formulas in 0.01 units, one rational each (D1213 ②). */
function oracle(input: EconomicValueAddedInput) {
  const v = Object.fromEntries(fields.map((f) => [f, BigInt(input[f].replace(".", ""))])) as Units;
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
});

// FAMA-72 (D1290) AC 1: over 20,000 seeded random inputs (seed 72) the page's result equals an
// independent oracle written from the task book's formulas, rounding half a cent up from the
// exact fractions. On every result: D = V − P, D0 ≤ D1 ≤ 1.5 × D0 + ½ cent (D1 is
// rounded half up, e.g. 0.27 at 50% is 0.41) and D0 ≤ V ≤ 15,000 × D0.
// Grouped, D1 is at most 12 characters and V and D at most 17. All six branches occur, because a
// quarter of the inputs set g = 0 and another quarter set P = V. The rounding is the shared
// `roundedUnits`, called exactly twice in the calculation; case t1 shows V is not recomputed from
// the rounded D1.
import { calculateStockValuation, type StockValuationInput } from "@erp/core/application";
import { ma31Contrasts as contrasts } from "@erp/core/textbook";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch, figuresOf, grouped } from "../support/stock-valuation.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const R = 10_000n;
const MAX_DIVIDEND = 99_999_999n;
const MAX_PRICE = 99_999_999_999n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) =>
  `${units < 0n ? "-" : ""}${twoPlaces(units < 0n ? -units : units)}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** x ÷ d (x ≥ 0, d > 0) rounded half up. Written apart from the code under test. */
const halfUp = (x: bigint, d: bigint) => (2n * x + d) / (2n * d);

/** An amount of a random magnitude from 0.01 to `max` that often lands on either end. */
function amount(next: Next, max: bigint) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? 1n : max;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, 1n, top < max ? top : max);
}

function unitsOf(input: StockValuationInput) {
  return {
    dividend: cents(input.dividend),
    growthRate: cents(input.growthRate),
    requiredReturn: cents(input.requiredReturn),
    price: cents(input.price),
  };
}

const bySign = <T>(value: bigint, [positive, negative, zero]: readonly [T, T, T]) =>
  value > 0n ? positive : value < 0n ? negative : zero;

/** The task book's rows (D1290 ④) in cents: D1 and V from the exact D0 × (1 + g). */
function oracleCents(input: StockValuationInput) {
  const { dividend, growthRate, requiredReturn, price } = unitsOf(input);
  const value = halfUp(dividend * (R + growthRate), requiredReturn - growthRate);
  return { next: halfUp(dividend * (R + growthRate), R), value, difference: value - price };
}

/** The task book's figures and claims (D1290 ⑤), keys in the result's order. */
function oracle(input: StockValuationInput) {
  const rows = oracleCents(input);
  return {
    status: "calculated",
    nextDividend: signed(rows.next),
    shareValue: signed(rows.value),
    valueLessPrice: signed(rows.difference),
    claims: {
      growth: unitsOf(input).growthRate === 0n ? "zero" : "constant",
      decision: bySign(rows.difference, ["worth", "notWorth", "equal"] as const),
    },
  };
}

function randomInput(next: Next): StockValuationInput {
  const roll = next(4n);
  const growthRate = next(4n) === 0n ? 0n : next(5_001n);
  const input = {
    dividend: twoPlaces(amount(next, MAX_DIVIDEND)),
    growthRate: twoPlaces(growthRate),
    requiredReturn: twoPlaces(inRange(next, growthRate + 1n, R)),
    price: twoPlaces(amount(next, MAX_PRICE)),
  };
  if (roll !== 1n) return input;
  const { value } = oracleCents(input);
  return value <= MAX_PRICE ? { ...input, price: twoPlaces(value) } : input;
}

const next = seededGenerator(72);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: StockValuationInput) => `input ${JSON.stringify(input)}`;

describe("MA-31 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateStockValuation(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: D = V − P, D0 ≤ D1 ≤ 1.5 × D0 + ½ cent, D0 ≤ V ≤ 15,000 × D0", () => {
    for (const input of inputs) {
      const figures = figuresOf(input);
      const { dividend, price } = unitsOf(input);
      const [next, value] = [cents(figures.nextDividend), cents(figures.shareValue)];
      const facts = [
        cents(figures.valueLessPrice) === value - price,
        dividend <= next && 2n * next <= 3n * dividend + 1n,
        dividend <= value && value <= 15_000n * dividend,
      ];
      expect(facts, where(input)).toEqual([true, true, true]);
    }
  });

  it("each result: grouped D1 at most 12 characters, V and D at most 17", () => {
    for (const input of inputs) {
      const figures = figuresOf(input);
      const widths = [figures.nextDividend, figures.shareValue, figures.valueLessPrice].map(
        (figure) => grouped(figure).length,
      );
      expect(widths[0] <= 12 && widths[1] <= 17 && widths[2] <= 17, where(input)).toBe(true);
    }
  });

  it("all six branches occur", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });

  it("D1 and V are rounded by the shared roundedUnits, once each", () => {
    const source = readFileSync(
      new URL("../../src/contracts/stock-valuation-calc.ts", import.meta.url),
      "utf8",
    );
    expect(source).toContain('import { fixed, roundedUnits } from "./exact-decimal.ts";');
    expect(source.match(/roundedUnits\(/gu)).toHaveLength(2);
    // t1: V from the exact D1 0.015 is 150.00; from the rounded 0.02 it would be 200.00.
    expect(figuresOf(contrasts.halfDividend.inputs).shareValue).toBe("150.00");
  });
});

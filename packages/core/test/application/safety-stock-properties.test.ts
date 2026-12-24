// FAMA-93 (D1348) AC 1: over 4,000 seeded random inputs (seed 93, drawn in the spirit of the PO's
// recompute script: costs log-uniform or small, five distinct levels below 200, 2,000 or the upper
// bound, probabilities split over one to five rows; one time in twenty a probability is off by
// 0.01% or two levels are equal) the page's result equals an independent oracle, or the first
// whole-set rule broken. On the exact values: candidates rise in safety stock while the expected
// shortage strictly falls, the lowest total is no higher than any other, `positive` ⇔ the carrying
// cost is below the stockout cost saved against no safety stock, and `stockout = none` ⇔ no demand
// above the reorder point is possible. Every figure is within the task book's widths (宽度); every
// claim pair, both rules and a tie occur.
import {
  calculateSafetyStock as calculate,
  type SafetyStockInput,
} from "@erp/core/contracts/safety-stock";
import { describe, expect, it } from "vitest";
import {
  type ExactOption,
  exactOf,
  grouped,
  less,
  oracleOf,
  positive,
  sub,
} from "../support/safety-stock.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 4_000;
const ROWS = 5;
const PERCENT = 10_000n;
const clamp = (value: bigint, low: bigint, high: bigint) =>
  value < low ? low : value > high ? high : value;

/** A whole number with up to `digits` digits, roughly log-uniform. */
function logUniform(next: Next, digits: bigint) {
  const low = 10n ** next(digits);
  return low + next(9n * low);
}

/** `count` distinct whole numbers below `bound`, rising. */
function distinct(next: Next, count: number, bound: bigint): bigint[] {
  const picked = new Set<bigint>();
  while (picked.size < count) picked.add(next(bound));
  return [...picked].sort((a, b) => (a < b ? -1 : 1));
}

/** 100% split over one to five rows, the rest 0. */
function probabilities(next: Next): bigint[] {
  const used = Number(next(BigInt(ROWS))) + 1;
  const cuts = [0n, ...distinct(next, used - 1, PERCENT - 1n).map((cut) => cut + 1n), PERCENT];
  const parts = cuts.slice(1).map((cut, i) => cut - (cuts[i] ?? 0n));
  const rows = distinct(next, used, BigInt(ROWS));
  return Array.from({ length: ROWS }, (_, row) => {
    const at = rows.indexOf(BigInt(row));
    return at < 0 ? 0n : (parts[at] ?? 0n);
  });
}

/** A unit cost in cents: zero one time in twenty, else log-uniform up to 999,999.99. */
const unitCost = (next: Next) =>
  next(20n) === 0n ? 0n : clamp(logUniform(next, 9n), 0n, 99_999_999n);

function randomInput(next: Next): SafetyStockInput {
  const orders = clamp(logUniform(next, 7n), 1n, 999_999n);
  const small = next(10n) < 3n;
  const [stockout, carrying] = small
    ? [next(1001n), next(1001n)]
    : [unitCost(next), unitCost(next)];
  const top = [201n, 2_001n, 10_000_000n][Number(next(3n))] ?? 201n;
  const demand = distinct(next, ROWS, top);
  const percent = probabilities(next);
  if (next(20n) === 0n) {
    const row = Number(next(BigInt(ROWS)));
    percent[row] = clamp((percent[row] ?? 0n) + (next(2n) === 0n ? -1n : 1n), 0n, PERCENT);
  }
  if (next(20n) === 0n) {
    const row = Number(next(BigInt(ROWS - 1)));
    demand[row + 1] = demand[row] ?? 0n;
  }
  const text: Record<string, string> = {
    ordersPerYear: twoPlaces(orders),
    stockoutCostPerUnit: twoPlaces(stockout),
    carryingCostPerUnit: twoPlaces(carrying),
  };
  for (let row = 0; row < ROWS; row++) {
    text[`demand${row + 1}`] = String(demand[row]);
    text[`probability${row + 1}`] = twoPlaces(percent[row] ?? 0n);
  }
  return text as SafetyStockInput;
}

describe("MA-43 properties (seed 93, 4,000 inputs)", () => {
  const next = seededGenerator(93);
  const results = Array.from({ length: RUNS }, () => {
    const input = randomInput(next);
    return [input, calculate(input)] as const;
  });
  const exact = results.flatMap(([input]) => {
    const values = exactOf(input);
    return "rule" in values ? [] : [[input, values] as const];
  });

  it("every result equals the oracle: options, the lowest, the tie and the claims, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(oracleOf(input));
  });

  it("candidates rise in safety stock while the expected shortage strictly falls", () => {
    for (const [input, { options }] of exact) {
      expect(options.length, JSON.stringify(input)).toBeLessThanOrEqual(ROWS);
      options.slice(1).forEach((option, i) => {
        const before = options[i] as ExactOption;
        expect(less(before.B, option.B) && less(option.S, before.S), JSON.stringify(input)).toBe(
          true,
        );
      });
    }
  });

  it("the lowest total is no higher than any; the claims mean what the task book says", () => {
    for (const [input, { levels, options, lowestIndex }] of exact) {
      const lowest = options[lowestIndex] as ExactOption;
      const none = options[0] as ExactOption;
      for (const option of options)
        expect(less(option.TC, lowest.TC), JSON.stringify(input)).toBe(false);
      const saved = less(lowest.CC, sub(none.SC, lowest.SC));
      expect(positive(lowest.B), JSON.stringify(input)).toBe(saved);
      const above = levels.some((l) => positive(l.probability) && less(lowest.R, l.demand));
      expect(positive(lowest.S), JSON.stringify(input)).toBe(above);
    }
  });

  it("every figure is within the task book's widths, grouped: quantities 12, costs 25", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated") continue;
      for (const option of result.options) {
        const quantities = [option.safetyStock, option.reorderPoint, option.expectedShortage];
        for (const value of [result.meanDemand, ...quantities])
          expect(grouped(value).length, JSON.stringify(input)).toBeLessThanOrEqual(12);
        for (const value of [option.stockoutCost, option.carryingCost, option.totalCost])
          expect(grouped(value).length, JSON.stringify(input)).toBeLessThanOrEqual(25);
      }
    }
  });

  it("every claim pair, both whole-set rules and a tie occur; no field issue", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.safetyStock}/${result.claims.stockout}`
          : result.status === "invalid"
            ? result.issues.map(({ code }) => code).join()
            : "fieldIssues",
      ),
    );
    expect(seen.has("fieldIssues")).toBe(false);
    for (const expected of [
      ...["probability_sum", "levels_not_increasing"],
      ...["none/none", "none/remaining", "positive/none", "positive/remaining"],
    ])
      expect(seen.has(expected), expected).toBe(true);
    expect(results.some(([, result]) => result.status === "calculated" && result.tie)).toBe(true);
  });
});

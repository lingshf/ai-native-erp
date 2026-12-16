// FAMA-63 (D1251) AC 1–2: over 20,000 seeded random inputs (seed 63) the page's result equals an
// independent oracle written from the task book's formulas (each line rounded half away from zero
// by its own integer arithmetic), the translated statement balances to the cent, and this year's
// difference is within 2 cents of the unrounded textbook formula, compared as exact fractions.
import {
  calculateFxStatementTranslation,
  type FxStatementTranslationInput,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../support/fx-statement-translation.ts";
import { seededGenerator } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX_AMOUNT = 99_999_999_999n;
const MAX_RATE = 999_999n;

const decimal = (units: bigint, places: number): string => {
  if (units < 0n) return `-${decimal(-units, places)}`;
  const scale = 10n ** BigInt(places);
  return `${units / scale}.${String(units % scale).padStart(places, "0")}`;
};
const units = (text: string) => BigInt(text.replace(".", ""));
const clamp = (value: bigint, low: bigint, high: bigint) =>
  value < low ? low : value > high ? high : value;
/** true with probability percent ÷ 100. */
const chance = (next: Next, percent: bigint) => next(100n) < percent;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A rate near another, or the same one a tenth of the time, so near-zero differences occur. */
const nearRate = (next: Next, rate: bigint) =>
  chance(next, 10n)
    ? rate
    : inRange(next, clamp(rate - 5_000n, 1n, MAX_RATE), clamp(rate + 5_000n, 1n, MAX_RATE));

/** The evidence script's draw (recompute-fama63.py, seed 63): a magnitude, then each field. */
function randomInput(next: Next): FxStatementTranslationInput {
  const top = clamp(chance(next, 20n) ? 10_000n : 10n ** inRange(next, 3n, 11n), 1n, MAX_AMOUNT);
  const [a, l, k] = [inRange(next, 1n, top), inRange(next, 1n, top), inRange(next, 1n, top)];
  const np = chance(next, 5n) ? 0n : inRange(next, -top, top);
  const rC = inRange(next, 1n, chance(next, 50n) ? 120_000n : MAX_RATE);
  const [rK, rAvg] = [nearRate(next, rC), nearRate(next, rC)];
  const re0 = inRange(next, -top, top);
  let oci0 = chance(next, 50n) ? 0n : inRange(next, -top, top);
  // A third of the time the opening difference makes the unrounded difference about zero.
  if (chance(next, 30n)) {
    const nearZero = ((a - l) * rC - k * rK - np * rAvg) / 10_000n - re0;
    oci0 = clamp(nearZero, -MAX_AMOUNT, MAX_AMOUNT);
  }
  return {
    totalAssets: decimal(a, 2),
    totalLiabilities: decimal(l, 2),
    paidInCapital: decimal(k, 2),
    netProfit: decimal(np, 2),
    openingRetainedEarnings: decimal(re0, 2),
    openingTranslationDifference: decimal(oci0, 2),
    closingRate: decimal(rC, 4),
    capitalRate: decimal(rK, 4),
    averageRate: decimal(rAvg, 4),
  };
}

/** cents × rate ÷ 10,000, half away from zero, by quotient and remainder. */
function rounded(cents: bigint, rate: bigint): bigint {
  const product = cents * rate;
  const size = product < 0n ? -product : product;
  const whole = size / 10_000n + (2n * (size % 10_000n) >= 10_000n ? 1n : 0n);
  return product < 0n ? -whole : whole;
}

/** The task book's table (D1251 ③). */
function oracle(input: FxStatementTranslationInput) {
  const [a, l, k, np, re0, oci0, rC, rK, rAvg] = Object.values(input).map(units);
  const [assets, liabilities, capital, profit] = [
    rounded(a, rC),
    rounded(l, rC),
    rounded(k, rK),
    rounded(np, rAvg),
  ];
  const retained = re0 + profit;
  const closing = assets - liabilities - capital - retained;
  const difference = closing - oci0;
  const sign = difference > 0n ? "gain" : difference < 0n ? "loss" : "none";
  return {
    status: "calculated",
    assets: decimal(assets, 2),
    liabilities: decimal(liabilities, 2),
    paidInCapital: decimal(capital, 2),
    netProfit: decimal(profit, 2),
    closingRetainedEarnings: decimal(retained, 2),
    closingTranslationDifference: decimal(closing, 2),
    translationDifference: decimal(difference, 2),
    equity: decimal(assets - liabilities, 2),
    foreignRetainedEarnings: decimal(a - l - k, 2),
    foreignEquity: decimal(a - l, 2),
    claims: { differenceSign: sign },
  };
}

/** The textbook's unrounded difference in ten-thousandths of a cent. */
function unroundedDifference(input: FxStatementTranslationInput): bigint {
  const [a, l, k, np, re0, oci0, rC, rK, rAvg] = Object.values(input).map(units);
  return (a - l) * rC - k * rK - (re0 * 10_000n + np * rAvg) - oci0 * 10_000n;
}

const next = seededGenerator(63);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const results = inputs.map((input) => [input, calculateFxStatementTranslation(input)] as const);
const at = (index: number, input: FxStatementTranslationInput) =>
  `input #${index} ${JSON.stringify(input)}`;

describe("FA-32 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claim, keys in order", () => {
    for (const [index, [input, result]] of results.entries()) {
      expect(JSON.stringify(result), at(index, input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each translated statement balances: A′ = L′ + K′ + RE′ + OCI′", () => {
    for (const [index, [input, result]] of results.entries()) {
      if (result.status !== "calculated") throw new Error(at(index, input));
      const right = [
        result.liabilities,
        result.paidInCapital,
        result.closingRetainedEarnings,
        result.closingTranslationDifference,
      ].reduce((sum, text) => sum + units(text), 0n);
      expect(units(result.assets), at(index, input)).toBe(right);
    }
  });

  it("Δ is strictly within 2 cents of the unrounded formula", () => {
    for (const [index, [input, result]] of results.entries()) {
      if (result.status !== "calculated") throw new Error(at(index, input));
      const gap = units(result.translationDifference) * 10_000n - unroundedDifference(input);
      expect((gap < 0n ? -gap : gap) < 20_000n, at(index, input)).toBe(true);
    }
  });

  it("all nine branches are reached: three claim values × the net profit's three signs", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });
});

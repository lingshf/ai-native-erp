// FAMA-98 (D1364): over 4,000 seeded random inputs (seed 98: either timing, often an end of a
// range: K of 0.01, 9,999,999.99 or a few cents, n of 1, 2 or 10, r of 0 or 30%) the page's
// result equals an independent oracle written from the task book's formulas as exact fractions
// of a cent, each balance rounded once half away from zero and each shown interest the shown
// closing less the shown opening. Exactly, the last balance is K (deferred) and the first is K
// (advance), and the yearly interests add up to F. The shown rows keep opening + interest =
// closing, chain, never go negative and stay within 0.01 of the rounded exact interest; the
// totals stay within 0.01; every figure is at most 14 characters grouped; the claims agree with
// the timing and the rate; all six reachable combinations occur. There is no whole-set rule.
// Nothing rounds by floating point. The evidence's random counts come from Python's generator
// and are not repeated here.
import {
  type SignificantFinancingFigures,
  type SignificantFinancingInput,
  calculateSignificantFinancing as calculate,
} from "@erp/core/contracts/significant-financing";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
/** An exact amount: numerator ÷ denominator cents, the denominator positive. */
type Fraction = readonly [bigint, bigint];
const RUNS = 4_000;
const MAX_CENTS = 999_999_999n;
const MAX_YEARS = 10n;
const MAX_RATE = 3_000n;
const WHOLE_RATE = 10_000n;
const WIDTH = 14;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const whole = (value: bigint): Fraction => [value, 1n];
const plus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
const minus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d - c * b, b * d];
const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
const absolute = ([n, d]: Fraction): Fraction => [n < 0n ? -n : n, d];
/** Whole cents, half away from zero. */
function rounded([n, d]: Fraction) {
  const size = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -size : size;
}
const shown = (amount: Fraction) => twoPlaces(rounded(amount));
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const cents = (text: string) => BigInt(text.replace(".", ""));
const near = (left: bigint, right: bigint) => (left > right ? left - right : right - left);
const deferred = (input: SignificantFinancingInput) => input.timing === "deferred";
const applied = (input: SignificantFinancingInput) => BigInt(input.years) <= 1n;

/** One of the edges by the roll, or a value anywhere in the range. */
function edgeOr(next: Next, edges: readonly bigint[], low: bigint, high: bigint) {
  const roll = Number(next(BigInt(edges.length * 2)));
  return roll < edges.length ? (edges[roll] as bigint) : inRange(next, low, high);
}

function randomInput(next: Next): SignificantFinancingInput {
  const small = inRange(next, 1n, 9n);
  return {
    timing: next(2n) === 0n ? "deferred" : "advance",
    consideration: twoPlaces(edgeOr(next, [1n, MAX_CENTS, small], 1n, MAX_CENTS)),
    years: String(edgeOr(next, [1n, 2n, MAX_YEARS], 1n, MAX_YEARS)),
    discountRate: twoPlaces(edgeOr(next, [0n, MAX_RATE], 0n, MAX_RATE)),
  };
}

/** The exact balances B₀…Bₙ: K discounted n years (deferred) or K (advance), grown by r yearly. */
function exactBalances(input: SignificantFinancingInput) {
  const [k, n, r] = [cents(input.consideration), BigInt(input.years), cents(input.discountRate)];
  const grown = WHOLE_RATE + r;
  const balances: Fraction[] = [deferred(input) ? [k * WHOLE_RATE ** n, grown ** n] : whole(k)];
  for (let year = 1n; year <= n; year += 1n) {
    const [numerator, denominator] = balances[balances.length - 1] as Fraction;
    balances.push([numerator * grown, denominator * WHOLE_RATE]);
  }
  return balances;
}

/** P exactly: K under the expedient, else the first balance (deferred) or the last (advance). */
function exactPrice(input: SignificantFinancingInput, balances: readonly Fraction[]) {
  if (applied(input)) return whole(cents(input.consideration));
  return balances[deferred(input) ? 0 : balances.length - 1] as Fraction;
}

/** Table 2 shown: each balance rounded once, interest = shown closing − shown opening. */
function shownRows(balances: readonly Fraction[]) {
  return balances.slice(1).map((closing, index) => {
    const [from, to] = [rounded(balances[index] as Fraction), rounded(closing)];
    return { opening: twoPlaces(from), interest: twoPlaces(to - from), closing: twoPlaces(to) };
  });
}

/** The task book's figures in cents and its claims, written apart from the calculation. */
function oracle(input: SignificantFinancingInput) {
  const balances = exactBalances(input);
  const consideration = whole(cents(input.consideration));
  const price = exactPrice(input, balances);
  const order = compare(price, consideration);
  return {
    status: "calculated",
    consideration: shown(consideration),
    transactionPrice: shown(price),
    financingComponent: shown(absolute(minus(consideration, price))),
    schedule: applied(input) ? [] : shownRows(balances),
    claims: {
      expedient: applied(input) ? "applied" : "notApplied",
      price: order < 0n ? "below" : order > 0n ? "above" : "equal",
    },
  };
}

/** Exactly: deferred ends at K, advance starts at K, each interest is the opening times r. */
function checkExact(input: SignificantFinancingInput) {
  const balances = exactBalances(input);
  const [first, last] = [balances[0], balances[balances.length - 1]] as [Fraction, Fraction];
  const consideration = whole(cents(input.consideration));
  expect(compare(deferred(input) ? last : first, consideration)).toBe(0n);
  const rate = cents(input.discountRate);
  const interests = balances.slice(1).map((closing, index) => {
    const [numerator, denominator] = balances[index] as Fraction;
    const interest = minus(closing, [numerator, denominator]);
    expect(compare(interest, [numerator * rate, denominator * WHOLE_RATE])).toBe(0n);
    return interest;
  });
  const component = absolute(minus(consideration, deferred(input) ? first : last));
  expect(compare(interests.reduce(plus, whole(0n)), component)).toBe(0n);
}

/** Table 2's shown rows chain, add up and stay within 0.01 of each rounded exact interest. */
function checkRows(result: SignificantFinancingFigures, input: SignificantFinancingInput) {
  const balances = exactBalances(input);
  result.schedule.forEach(({ opening, interest, closing }, index) => {
    expect(cents(opening) + cents(interest)).toBe(cents(closing));
    expect(cents(interest)).toBeGreaterThanOrEqual(0n);
    if (index > 0) expect(opening).toBe(result.schedule[index - 1]?.closing);
    const exact = minus(balances[index + 1] as Fraction, balances[index] as Fraction);
    expect(near(cents(interest), rounded(exact))).toBeLessThanOrEqual(1n);
  });
  const total = result.schedule.reduce((sum, year) => sum + cents(year.interest), 0n);
  const component = cents(result.financingComponent);
  if (!applied(input)) expect(near(total, component)).toBeLessThanOrEqual(1n);
}

/** Table 1 within 0.01, the schedule's ends at P and K, and the claims by timing and rate. */
function checkTotals(result: SignificantFinancingFigures, input: SignificantFinancingInput) {
  const [k, p, f] = [result.consideration, result.transactionPrice, result.financingComponent];
  const [low, high] = deferred(input) ? [p, k] : [k, p];
  expect(near(cents(low) + cents(f), cents(high))).toBeLessThanOrEqual(1n);
  if (!applied(input)) {
    expect(result.schedule[0]?.opening).toBe(low);
    expect(result.schedule[result.schedule.length - 1]?.closing).toBe(high);
  }
  const { expedient, price } = result.claims;
  expect(price).not.toBe(deferred(input) ? "above" : "below");
  expect(price === "equal").toBe(expedient === "applied" || cents(input.discountRate) === 0n);
}

describe("FA-48 properties (seed 98, 4,000 inputs)", () => {
  const next = seededGenerator(98);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every input passes the field rules and is calculated: no whole-set rule", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).toBe("calculated");
  });

  it("every result equals the oracle: the figures, the schedule and the claims", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(oracle(input));
  });

  it("deferred ends at K, advance starts at K, each interest is B × r, they add up to F", () => {
    for (const input of inputs) checkExact(input);
  });

  it("the shown rows chain and add up; table 1 and the claims agree with the timing", () => {
    for (const [input, result] of calculated) {
      checkRows(result, input);
      checkTotals(result, input);
    }
  });

  it("every figure is at most 14 characters grouped", () => {
    for (const [, result] of calculated) {
      const { consideration, transactionPrice, financingComponent, schedule } = result;
      const rows = schedule.flatMap((year) => [year.opening, year.interest, year.closing]);
      for (const value of [consideration, transactionPrice, financingComponent, ...rows])
        expect(grouped(value).length, value).toBeLessThanOrEqual(WIDTH);
    }
  });

  it("all six reachable claim combinations occur, by timing", () => {
    const seen = new Set(
      calculated.map(([{ timing }, { claims }]) => `${timing}/${claims.expedient}/${claims.price}`),
    );
    expect([...seen].sort()).toEqual([
      "advance/applied/equal",
      "advance/notApplied/above",
      "advance/notApplied/equal",
      "deferred/applied/equal",
      "deferred/notApplied/below",
      "deferred/notApplied/equal",
    ]);
  });
});

describe("FA-48 exact arithmetic", () => {
  it("whole units only: no toFixed, parseFloat, Math, Number( or ** in the calculation", () => {
    const source = ["", "-calc", "-claims", "-claim-text", "-fields", "-schema"]
      .map((part) => `significant-financing${part}.ts`)
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\.|Number\(|(?<!\/)\*\*/u);
  });
});

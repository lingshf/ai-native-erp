// FAMA-78 (D1312) AC 1 and 3: over 20,000 seeded random inputs (seed 78, drawn as the PO's recompute
// script draws them) the page's result equals an independent oracle written from the task book's
// formulas with exact fractions, each figure rounded once half away from zero, or the whole-set
// rule when r ≥ u. On every result: replication and risk neutrality give the same exact call and
// put with 0 < p < 1; TV = C − IV to the cent; every figure within the 宽度 bounds (0 ≤ C ≤ S0,
// 0 ≤ P ≤ K, 0 ≤ B ≤ Sd ≤ S0 ≤ Su ≤ 109,999,999.89, H and p from 0 to 1, TV ≥ 0); grouped, every
// amount at most 14 characters; and the claims are the gate's (S0 > K, TV > 0). All four claim
// cells occur.
import {
  calculateOptionValuation,
  type OptionValuationInput,
} from "@erp/core/contracts/option-valuation";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  everyCell,
  type Fraction,
  figuresOf,
  floorAtZero,
  grouped,
  minus,
  over,
  plus,
  principlesOf,
  same,
  times,
  units,
} from "../support/option-valuation.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const R = 10_000n;
const MAX_PRICE = 999_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 7n);
  return inRange(next, low, near < high ? near : high);
}

/** Half the strikes are drawn around the stock price, so both moneyness values are common. */
function randomInput(next: Next): OptionValuationInput {
  const stock = pick(next, 1n, MAX_PRICE);
  const around = stock + inRange(next, -stock, stock);
  const strike = next(2n) ? pick(next, 1n, MAX_PRICE) : around < 1n ? 1n : around;
  return {
    stockPrice: twoPlaces(stock),
    upMove: twoPlaces(pick(next, 1n, 100_000n)),
    downMove: twoPlaces(pick(next, 1n, 9_999n)),
    strikePrice: twoPlaces(strike < MAX_PRICE ? strike : MAX_PRICE),
    riskFreeRate: twoPlaces(pick(next, 0n, 10_000n)),
  };
}

/** x ÷ d rounded half away from zero, d > 0. */
function rounded([numerator, denominator]: Fraction) {
  const size = numerator < 0n ? -numerator : numerator;
  const whole = (2n * size + denominator) / (2n * denominator);
  return numerator < 0n ? -whole : whole;
}
const amount = (value: Fraction) => twoPlaces(rounded(value));
const fourPlaces = (value: Fraction) => {
  const whole = rounded(times(value, [R, 1n]));
  return `${whole / R}.${String(whole % R).padStart(4, "0")}`;
};

/** The task book's table (D1312 计算) from exact fractions: amounts in cents, H and p plain. */
function oracle(input: OptionValuationInput) {
  const [S0, u, d, K, r] = Object.values(input).map((text) => units(text));
  if (r >= u) return { status: "invalid", issues: [{ path: [], code: "rate_not_below_up_move" }] };
  const S: Fraction = [S0, 1n];
  const strike: Fraction = [K, 1n];
  const Su: Fraction = [S0 * (R + u), R];
  const Sd: Fraction = [S0 * (R - d), R];
  const [Cu, Cd] = [floorAtZero(minus(Su, strike)), floorAtZero(minus(Sd, strike))];
  const H = over(minus(Cu, Cd), minus(Su, Sd));
  const growth: Fraction = [R + r, R];
  const B = over(minus(times(H, Sd), Cd), growth);
  const C = minus(times(H, S), B);
  const intrinsic = S0 > K ? S0 - K : 0n;
  const time = rounded(C) - intrinsic;
  return {
    status: "calculated",
    upPrice: amount(Su),
    downPrice: amount(Sd),
    upPayoff: amount(Cu),
    downPayoff: amount(Cd),
    hedgeRatio: fourPlaces(H),
    borrowing: amount(B),
    callValue: amount(C),
    upProbability: fourPlaces([r + d, u + d]),
    putValue: amount(plus(minus(C, S), over(strike, growth))),
    intrinsicValue: twoPlaces(intrinsic),
    timeValue: twoPlaces(time),
    claims: {
      moneyness: S0 > K ? "inTheMoney" : "notInTheMoney",
      timeValue: time > 0n ? "hasTimeValue" : "noTimeValue",
    },
  };
}

const next = seededGenerator(78);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const valid = inputs.filter((input) => calculateOptionValuation(input).status === "calculated");
const where = (input: OptionValuationInput) => `input ${JSON.stringify(input)}`;
const within = (value: bigint, low: bigint, high: bigint) => low <= value && value <= high;
const fourPlaceRows = new Set(["hedgeRatio", "upProbability"]);

describe("MA-35 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order, or the whole-set rule", () => {
    for (const input of inputs) {
      const result = calculateOptionValuation(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
    expect(valid.length).toBeGreaterThan(RUNS / 2);
    expect(valid.length).toBeLessThan(RUNS);
  });

  it("each result: both principles give the same exact call and put, 0 < p < 1", () => {
    for (const input of valid) {
      const { probability, call, put } = principlesOf(input);
      const [numerator, denominator] = probability;
      const facts = [
        same(call[0], call[1]) && same(call[0], call[2]),
        same(put[0], put[1]) && same(put[0], put[2]),
        0n < numerator && numerator < denominator,
      ];
      expect(facts, where(input)).toEqual([true, true, true]);
    }
  });

  it("each result: TV = C − IV and every figure stays within the 宽度 bounds", () => {
    for (const input of valid) {
      const f = figuresOf(input);
      const [S0, K] = [units(input.stockPrice), units(input.strikePrice)];
      const [Su, Sd, C, B, P, IV, TV] = [
        f.upPrice,
        f.downPrice,
        f.callValue,
        f.borrowing,
        f.putValue,
        f.intrinsicValue,
        f.timeValue,
      ].map(units);
      const facts = [
        TV === C - IV && TV >= 0n,
        within(C, 0n, S0) && within(P, 0n, K) && within(B, 0n, Sd),
        Sd <= S0 && within(Su, S0, 10_999_999_989n),
        within(units(f.hedgeRatio), 0n, R) && within(units(f.upProbability), 0n, R),
      ];
      expect(facts, where(input)).toEqual([true, true, true, true]);
    }
  });

  it("each result: every grouped amount is at most 14 characters", () => {
    for (const input of valid) {
      const figures = Object.entries(figuresOf(input));
      const amounts = figures.filter(([key]) => key !== "claims" && !fourPlaceRows.has(key));
      const widest = Math.max(...amounts.map(([, value]) => grouped(String(value)).length));
      expect(widest, where(input)).toBeLessThanOrEqual(14);
    }
  });

  it("each result: the claims are the gate's — S0 > K, TV > 0", () => {
    for (const input of valid) {
      const figures = figuresOf(input);
      const inTheMoney = units(input.stockPrice) > units(input.strikePrice);
      expect(figures.claims, where(input)).toEqual({
        moneyness: inTheMoney ? "inTheMoney" : "notInTheMoney",
        timeValue: units(figures.timeValue) > 0n ? "hasTimeValue" : "noTimeValue",
      });
    }
  });

  it("all four claim cells occur", () => {
    const cells = new Set(valid.map(cellOf));
    expect([...cells].sort()).toEqual([...everyCell].sort());
  });
});

// FAMA-92 (D1347) AC 1 and 3: over 20,000 seeded random inputs (seed 92: often an end of a range,
// at times P equal to the exact S, R = 0 or R = E, and E, R or Q pushed just past their rule) the
// page's result equals an independent oracle written from the task book's formulas as exact
// fractions of a cent, each shown figure rounded once half away from zero, or the first whole-set
// rule broken. On every result G + A = P, I = C − Q and L = A − C hold exactly, I ≥ 0 and L ≥ 0;
// the shown I is the shown C less Q; the shown G + A, the ratios and A − C are within 0.01 of P,
// 100.00 and L; every figure is at most 16 characters grouped. All nine claim combinations and
// all three rules occur. Nothing in the calculation rounds by floating point.
import {
  type CustomerLoyaltyPointsInput,
  calculateCustomerLoyaltyPoints as calculate,
} from "@erp/core/contracts/customer-loyalty-points";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
/** An exact amount: numerator ÷ denominator cents, the denominator positive. */
type Fraction = readonly [bigint, bigint];
const RUNS = 20_000;
const MAX_CENTS = 99_999_999_999n;
const MAX_POINTS = 9_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const edgeOr = (next: Next, low: bigint, high: bigint) => {
  const roll = next(8n);
  return roll === 0n ? low : roll === 1n ? high : inRange(next, low, high);
};
const plus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
const minus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d - c * b, b * d];
const times = ([a, b]: Fraction, n: bigint, d = 1n): Fraction => [a * n, b * d];
const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
/** Non-negative cents to two places, half up. */
const shown = ([n, d]: Fraction) => twoPlaces((2n * n + d) / (2n * d));
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const units = (text: string) => BigInt(text.replace(".", ""));

function randomInput(next: Next): CustomerLoyaltyPointsInput {
  const granted = edgeOr(next, 1n, next(2n) ? 20_000n : MAX_POINTS);
  const value = edgeOr(next, 1n, 9_999n);
  const rate = next(3n) === 0n ? 10_000n : edgeOr(next, 1n, 10_000n);
  const goods = edgeOr(next, 1n, next(2n) ? 1_000_000_00n : MAX_CENTS);
  const pointsPrice = granted * value * rate;
  const atStandalone = next(4n) === 0n && pointsPrice % 10_000n === 0n;
  const total = goods + pointsPrice / 10_000n;
  const price = atStandalone && total <= MAX_CENTS ? total : edgeOr(next, 1n, MAX_CENTS);
  const expected = next(10n) === 0n ? granted + 1n : inRange(next, 1n, granted);
  const roll = next(10n);
  const redeemed =
    roll === 0n ? 0n : roll === 1n ? expected : roll === 2n ? expected + 1n : next(expected + 1n);
  return {
    contractPrice: twoPlaces(price),
    goodsStandalonePrice: twoPlaces(goods),
    pointsGranted: String(granted),
    pointValue: twoPlaces(value),
    expectedRedemptionRate: twoPlaces(rate),
    pointsRedeemed: String(redeemed > MAX_POINTS ? MAX_POINTS : redeemed),
    expectedTotalRedemption: String(expected > MAX_POINTS ? MAX_POINTS : expected),
    priorPointsRevenue: "0.00",
  };
}

/** The task book's formulas in cents, written apart from the calculation. */
function oracle(input: CustomerLoyaltyPointsInput) {
  const price: Fraction = [units(input.contractPrice), 1n];
  const goods: Fraction = [units(input.goodsStandalonePrice), 1n];
  const [n, r, e] = [input.pointsGranted, input.pointsRedeemed, input.expectedTotalRedemption].map(
    BigInt,
  ) as [bigint, bigint, bigint];
  const points = times(
    [units(input.pointValue), 1n],
    n * units(input.expectedRedemptionRate),
    10_000n,
  );
  const total = plus(goods, points);
  const allocated = (part: Fraction) => times(times(price, part[0], part[1]), total[1], total[0]);
  const [g, a] = [allocated(goods), allocated(points)];
  const c = times(a, r, e);
  const q: Fraction = [units(input.priorPointsRevenue), 1n];
  const invalid = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (e > n) return { exact: undefined, result: invalid("expected_exceeds_granted") };
  if (r > e) return { exact: undefined, result: invalid("redeemed_exceeds_expected") };
  if (compare(q, c) > 0) return { exact: undefined, result: invalid("prior_exceeds_cumulative") };
  const ratio = (part: Fraction) => shown(times(times(part, 10_000n), total[1], total[0]));
  const sign = compare(price, total);
  const result = {
    status: "calculated",
    pointsStandalonePrice: shown(points),
    standaloneTotal: shown(total),
    goodsAllocated: shown(g),
    pointsAllocated: shown(a),
    ratios: { goods: ratio(goods), points: ratio(points) },
    cumulativeRevenue: shown(c),
    currentRevenue: shown(minus(c, q)),
    contractLiability: shown(minus(a, c)),
    claims: {
      allocation: sign < 0n ? "discounted" : sign === 0n ? "atStandalone" : "premium",
      redemption: r === 0n ? "none" : r === e ? "complete" : "partial",
    },
  };
  return { exact: { price, g, a, c, q }, result };
}

/** Sets Q near the exact C (on it, a cent either side, or anywhere below) once the rest is drawn. */
function withPrior(next: Next, input: CustomerLoyaltyPointsInput): CustomerLoyaltyPointsInput {
  const { exact } = oracle(input);
  if (!exact) return input;
  const [n, d] = exact.c;
  const floor = n / d;
  const roll = next(5n);
  const prior = roll === 0n ? floor + 1n : roll === 1n ? floor : next(floor + 1n);
  return { ...input, priorPointsRevenue: twoPlaces(prior > MAX_CENTS ? MAX_CENTS : prior) };
}

describe("FA-45 properties (seed 92, 20,000 inputs)", () => {
  const next = seededGenerator(92);
  const inputs = Array.from({ length: RUNS }, () => withPrior(next, randomInput(next)));
  const results = inputs.map((input) => [input, calculate(input), oracle(input)] as const);

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claims, or the first rule", () => {
    for (const [input, result, { result: expected }] of results)
      expect(result, JSON.stringify(input)).toEqual(expected);
  });

  it("G + A = P, I = C − Q, L = A − C exactly; I, L ≥ 0; shown figures within 0.01", () => {
    for (const [input, result, { exact }] of results) {
      if (result.status !== "calculated" || !exact) continue;
      const { price, g, a, c, q } = exact;
      expect(compare(minus(price, g), a)).toBe(0n);
      expect(compare(c, q)).toBeGreaterThanOrEqual(0n);
      expect(compare(a, c)).toBeGreaterThanOrEqual(0n);
      const [cumulative, current] = [result.cumulativeRevenue, result.currentRevenue].map(units);
      expect(current, JSON.stringify(input)).toBe(cumulative - units(input.priorPointsRevenue));
      const near = (left: bigint, right: bigint) => (left > right ? left - right : right - left);
      const allocated = units(result.goodsAllocated) + units(result.pointsAllocated);
      expect(near(allocated, units(input.contractPrice))).toBeLessThanOrEqual(1n);
      const ratios = units(result.ratios.goods) + units(result.ratios.points);
      expect(near(ratios, 10_000n)).toBeLessThanOrEqual(1n);
      const liability = units(result.pointsAllocated) - cumulative;
      expect(near(liability, units(result.contractLiability))).toBeLessThanOrEqual(1n);
    }
  });

  it("every figure is at most 16 characters grouped", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      const { status: _, ratios, claims: __, ...figures } = result;
      for (const value of [...Object.values(ratios), ...Object.values(figures)])
        expect(grouped(value).length, value).toBeLessThanOrEqual(16);
    }
  });

  it("all nine claim combinations and all three rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.allocation}/${result.claims.redemption}`
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    const combinations = ["discounted", "atStandalone", "premium"].flatMap((allocation) =>
      ["none", "partial", "complete"].map((redemption) => `${allocation}/${redemption}`),
    );
    const rules = [
      "expected_exceeds_granted",
      "redeemed_exceeds_expected",
      "prior_exceeds_cumulative",
    ];
    expect([...seen].sort()).toEqual([...combinations, ...rules].sort());
  });
});

describe("FA-45 exact arithmetic", () => {
  it("whole units only: no toFixed, parseFloat, Math or ** in the calculation", () => {
    const source = ["", "-calc", "-claims", "-claim-text", "-fields", "-schema"]
      .map((part) => `customer-loyalty-points${part}.ts`)
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\.|(?<!\/)\*\*/u);
  });
});

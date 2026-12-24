// FAMA-94 (D1352): over 4,000 seeded random inputs (seed 94: often an end of a range, at times
// r1 = r0, a rate of 0 or 100%, k exactly n × r1, k = n or k = n + 1) the page's result equals an
// independent oracle written from the task book's formulas as exact fractions of a cent, each
// shown figure rounded once half away from zero, or the whole-set rule. On every result
// F0 + ΔF = F1, RP + dR = F1 and Rev0 − ΔF + dR = (n − k) × p hold exactly (and likewise for the
// cost side); the shown figures add up within 0.01; every figure is at most 15 characters
// grouped. All nine claim combinations and the rule occur. Nothing rounds by floating point.
import {
  calculateSalesWithRightOfReturn as calculate,
  type SalesWithRightOfReturnInput,
} from "@erp/core/contracts/sales-with-right-of-return";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
/** An exact amount: numerator ÷ denominator cents, the denominator positive. */
type Fraction = readonly [bigint, bigint];
const RUNS = 4_000;
const MAX_UNITS = 99_999n;
const MAX_UNIT_CENTS = 999_999n;
const WIDTH = 15;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const edgeOr = (next: Next, low: bigint, high: bigint) => {
  const roll = next(8n);
  return roll === 0n ? low : roll === 1n ? high : inRange(next, low, high);
};
const whole = (value: bigint): Fraction => [value, 1n];
const plus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d + c * b, b * d];
const minus = ([a, b]: Fraction, [c, d]: Fraction): Fraction => [a * d - c * b, b * d];
const compare = ([a, b]: Fraction, [c, d]: Fraction) => a * d - c * b;
/** Whole cents, half away from zero. */
function rounded([n, d]: Fraction) {
  const size = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -size : size;
}
const shown = (amount: Fraction) => {
  const cents = rounded(amount);
  return cents < 0n ? `-${twoPlaces(-cents)}` : twoPlaces(cents);
};
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const cents = (text: string) => BigInt(text.replace(".", ""));
const near = (left: bigint, right: bigint) => (left > right ? left - right : right - left);

function randomRate(next: Next) {
  const roll = next(6n);
  if (roll === 0n) return 0n;
  if (roll === 1n) return 10_000n;
  return roll === 2n ? 100n * inRange(next, 0n, 100n) : inRange(next, 0n, 10_000n);
}

function randomUnitsReturned(next: Next, sold: bigint, revisedRate: bigint) {
  const roll = next(6n);
  if (roll === 0n) return 0n;
  if (roll === 1n) return sold;
  if (roll === 2n) return sold + 1n > MAX_UNITS ? MAX_UNITS : sold + 1n;
  if (roll === 3n) return (sold * revisedRate) / 10_000n;
  return inRange(next, 0n, sold);
}

function randomInput(next: Next): SalesWithRightOfReturnInput {
  const sold = next(3n) === 0n ? 100n * inRange(next, 1n, 999n) : edgeOr(next, 1n, MAX_UNITS);
  const smallAmounts = next(4n) === 0n;
  const amount = () => (smallAmounts ? inRange(next, 1n, 9n) : edgeOr(next, 1n, MAX_UNIT_CENTS));
  const [price, cost] = [amount(), amount()];
  const expectedRate = randomRate(next);
  const revisedRate = next(4n) === 0n ? expectedRate : randomRate(next);
  return {
    quantitySold: String(sold),
    unitPrice: twoPlaces(price),
    unitCost: twoPlaces(cost),
    expectedReturnRate: twoPlaces(expectedRate),
    revisedReturnRate: twoPlaces(revisedRate),
    unitsReturned: String(randomUnitsReturned(next, sold, revisedRate)),
  };
}

/** One side of the task book's formulas, for the price (liability, revenue) or the cost. */
function exactSide(input: SalesWithRightOfReturnInput, unitAmount: bigint) {
  const [n, k] = [BigInt(input.quantitySold), BigInt(input.unitsReturned)];
  const total = whole(n * unitAmount);
  const at = (rate: string): Fraction => [n * unitAmount * cents(rate), 10_000n];
  const atSale = at(input.expectedReturnRate);
  const balance = at(input.revisedReturnRate);
  const change = minus(balance, atSale);
  const returned = whole(k * unitAmount);
  return {
    atSale,
    change,
    balance,
    returned,
    left: minus(balance, returned),
    recognisedAtSale: minus(total, atSale),
    recognisedChange: minus(whole(0n), change),
    cumulative: whole((n - k) * unitAmount),
  };
}
type ExactSide = ReturnType<typeof exactSide>;

/** The task book's figures in cents and its claims, written apart from the calculation. */
function oracle(input: SalesWithRightOfReturnInput) {
  const [n, k] = [BigInt(input.quantitySold), BigInt(input.unitsReturned)];
  if (k > n)
    return {
      sides: [],
      result: { status: "invalid", issues: [{ path: [], code: "returned_exceeds_sold" }] },
    };
  const price = exactSide(input, cents(input.unitPrice));
  const cost = exactSide(input, cents(input.unitCost));
  const [r0, r1] = [cents(input.expectedReturnRate), cents(input.revisedReturnRate)];
  const expectedBack: Fraction = [n * r1, 10_000n];
  const settled = compare(whole(k), expectedBack);
  const result = {
    status: "calculated",
    refundLiabilityAtSale: shown(price.atSale),
    returnAssetAtSale: shown(cost.atSale),
    refundLiabilityChange: shown(price.change),
    returnAssetChange: shown(cost.change),
    refundLiability: shown(price.balance),
    returnAsset: shown(cost.balance),
    refundsPaid: shown(price.returned),
    returnedGoodsCost: shown(cost.returned),
    refundLiabilityLeft: shown(price.left),
    returnAssetLeft: shown(cost.left),
    revenueAtSale: shown(price.recognisedAtSale),
    costAtSale: shown(cost.recognisedAtSale),
    revenueChange: shown(price.recognisedChange),
    costChange: shown(cost.recognisedChange),
    cumulativeRevenue: shown(price.cumulative),
    cumulativeCost: shown(cost.cumulative),
    claims: {
      reestimate: r1 < r0 ? "lower" : r1 === r0 ? "unchanged" : "higher",
      settlement: settled < 0n ? "fewer" : settled === 0n ? "asExpected" : "more",
    },
  };
  return { sides: [price, cost], result };
}

/** The exact identities of one side, and the shown figures' gaps (in cents) from them. */
function checkSide(side: ExactSide) {
  const s = (amount: Fraction) => rounded(amount);
  expect(compare(plus(side.atSale, side.change), side.balance)).toBe(0n);
  expect(compare(plus(side.returned, side.left), side.balance)).toBe(0n);
  const rows = plus(plus(side.recognisedAtSale, side.recognisedChange), side.left);
  expect(compare(rows, side.cumulative)).toBe(0n);
  expect(side.cumulative[1]).toBe(1n);
  expect(near(s(side.atSale) + s(side.change), s(side.balance))).toBeLessThanOrEqual(1n);
  expect(near(s(side.balance) - s(side.returned), s(side.left))).toBeLessThanOrEqual(1n);
  const shownRows = s(side.recognisedAtSale) + s(side.recognisedChange) + s(side.left);
  expect(near(shownRows, s(side.cumulative))).toBeLessThanOrEqual(1n);
}

describe("FA-46 properties (seed 94, 4,000 inputs)", () => {
  const next = seededGenerator(94);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input), oracle(input)] as const);

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claims, or the rule", () => {
    for (const [input, result, { result: expected }] of results)
      expect(result, JSON.stringify(input)).toEqual(expected);
  });

  it("F0 + ΔF = F1, RP + dR = F1 and the three revenue rows = (n − k) × p exactly", () => {
    for (const [, , { sides }] of results) for (const side of sides) checkSide(side);
  });

  it("every figure is at most 15 characters grouped", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      const { status: _, claims: __, ...figures } = result;
      for (const value of Object.values(figures))
        expect(grouped(value).length, value).toBeLessThanOrEqual(WIDTH);
    }
  });

  it("all nine claim combinations and the rule occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.reestimate}/${result.claims.settlement}`
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    const combinations = ["lower", "unchanged", "higher"].flatMap((reestimate) =>
      ["fewer", "asExpected", "more"].map((settlement) => `${reestimate}/${settlement}`),
    );
    expect([...seen].sort()).toEqual([...combinations, "returned_exceeds_sold"].sort());
  });
});

describe("FA-46 exact arithmetic", () => {
  it("whole units only: no toFixed, parseFloat, Math, Number( or ** in the calculation", () => {
    const source = ["", "-calc", "-claims", "-claim-text", "-fields", "-schema"]
      .map((part) => `sales-with-right-of-return${part}.ts`)
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\.|Number\(|(?<!\/)\*\*/u);
  });
});

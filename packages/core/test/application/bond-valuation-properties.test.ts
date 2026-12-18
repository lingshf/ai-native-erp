// FAMA-71 (D1285) AC 1: over 20,000 seeded random inputs (seed 71) the page's result equals an
// independent oracle written from the task book's formulas. The oracle discounts year by year from
// maturity, not as one sum, and rounds V and PVM once each half a cent away from zero. On every
// result: PVI = V − PVM, D = V − P, c = r gives V = M, I ≤ M, PVM ≤ M and V ≤ 31 × M. Grouped, I,
// PVM and P are at most 14 characters and V, PVI and D at most 17 (D1285 ⑤). Rounding to par
// never reverses the direction (c > r is never a discount). All nine branches occur, because a
// quarter of the inputs set c = r and another quarter set P = V. The rounding is the shared
// `roundedUnits`, called exactly three times in the calculation. The suite shares a module graph
// per worker, so the core project cannot vi.mock it; the source text and case t1 show it.
import { type BondValuationInput, calculateBondValuation } from "@erp/core/application";
import { ma30Contrasts as contrasts } from "@erp/core/textbook";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { roundedUnits } from "../../src/contracts/exact-decimal.ts";
import { branchOf, everyBranch, figuresOf, grouped } from "../support/bond-valuation.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
const R = 10_000n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) =>
  `${units < 0n ? "-" : ""}${twoPlaces(units < 0n ? -units : units)}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** x ÷ d (x ≥ 0, d > 0) rounded half up. Written apart from the code under test. */
const halfUp = (x: bigint, d: bigint) => (2n * x + d) / (2n * d);

/** A rate in basis points that often lands on 0, 100% or a common rate. */
function rate(next: Next) {
  const common = [0n, R, 800n, 1_000n];
  const roll = next(8n);
  return roll < 4n ? (common[Number(roll)] ?? 0n) : next(R + 1n);
}

/** An amount of a random magnitude from 0.01 that often lands on 0.01 or M. */
function amount(next: Next) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? 1n : MAX;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, 1n, top < MAX ? top : MAX);
}

function unitsOf(input: BondValuationInput) {
  return {
    faceValue: cents(input.faceValue),
    couponRate: cents(input.couponRate),
    discountRate: cents(input.discountRate),
    years: BigInt(input.years),
    price: cents(input.price),
  };
}

/**
 * V as an exact fraction by backward induction: at maturity M + I, then each year back divided by
 * (1 + r) and, except at the purchase date, one more coupon I = M × c added.
 */
function exactValue({ faceValue, couponRate, discountRate, years }: ReturnType<typeof unitsOf>) {
  const coupon = faceValue * couponRate; // I over R
  let numerator = faceValue * R + coupon;
  let denominator = R;
  for (let year = years; year >= 1n; year -= 1n) {
    numerator *= R;
    denominator *= R + discountRate;
    if (year > 1n) {
      numerator = numerator * R + coupon * denominator;
      denominator *= R;
    }
  }
  return { numerator, denominator };
}

const bySign = <T>(value: bigint, [positive, negative, zero]: readonly [T, T, T]) =>
  value > 0n ? positive : value < 0n ? negative : zero;

/** The task book's rows (D1285 ③) in cents. */
function oracleCents(input: BondValuationInput) {
  const units = unitsOf(input);
  const exact = exactValue(units);
  const value = halfUp(exact.numerator, exact.denominator);
  const principal = halfUp(
    units.faceValue * R ** units.years,
    (R + units.discountRate) ** units.years,
  );
  return {
    interest: halfUp(units.faceValue * units.couponRate, R),
    principal,
    value,
    difference: value - units.price,
  };
}

/** The task book's figures and claims (D1285 ④), keys in the result's order. */
function oracle(input: BondValuationInput) {
  const rows = oracleCents(input);
  const { faceValue } = unitsOf(input);
  return {
    status: "calculated",
    annualInterest: signed(rows.interest),
    interestPresentValue: signed(rows.value - rows.principal),
    principalPresentValue: signed(rows.principal),
    bondValue: signed(rows.value),
    valueLessPrice: signed(rows.difference),
    claims: {
      pricing: bySign(rows.value - faceValue, ["premium", "discount", "par"] as const),
      decision: bySign(rows.difference, ["worth", "notWorth", "equal"] as const),
    },
  };
}

function randomInput(next: Next): BondValuationInput {
  const couponRate = rate(next);
  const roll = next(4n);
  const input = {
    faceValue: twoPlaces(amount(next)),
    couponRate: twoPlaces(couponRate),
    discountRate: twoPlaces(roll === 0n ? couponRate : rate(next)),
    years: String(inRange(next, 1n, 30n)),
    price: twoPlaces(amount(next)),
  };
  if (roll !== 1n) return input;
  const { value } = oracleCents(input);
  return value >= 1n && value <= MAX ? { ...input, price: twoPlaces(value) } : input;
}

const next = seededGenerator(71);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: BondValuationInput) => `input ${JSON.stringify(input)}`;
const shownRows = [
  "annualInterest",
  "interestPresentValue",
  "principalPresentValue",
  "bondValue",
  "valueLessPrice",
] as const;
const widest = [14, 17, 14, 17, 17];

/** The page's five rows of a valid input in cents, in the order shown. */
function rowCents(input: BondValuationInput) {
  const figures = figuresOf(input);
  const [interest, interestValue, principal, value, difference] = shownRows.map((key) =>
    cents(figures[key]),
  ) as [bigint, bigint, bigint, bigint, bigint];
  return { interest, interestValue, principal, value, difference };
}

describe("MA-30 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateBondValuation(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: PVI = V − PVM, D = V − P; c = r gives V = M; I, PVM ≤ M; V ≤ 31 × M", () => {
    for (const input of inputs) {
      const { interest, interestValue, principal, value, difference } = rowCents(input);
      const units = unitsOf(input);
      const facts = [
        interestValue === value - principal,
        difference === value - units.price,
        units.couponRate !== units.discountRate || value === units.faceValue,
        interest <= units.faceValue && principal <= units.faceValue,
        value <= 31n * units.faceValue,
      ];
      expect(facts, where(input)).toEqual([true, true, true, true, true]);
    }
  });

  it("each result: grouped at most 14, 17, 14, 17 and 17 characters", () => {
    for (const input of inputs) {
      const figures = figuresOf(input);
      const widths = shownRows.map((key) => grouped(figures[key]).length);
      expect(
        widths.every((width, index) => width <= (widest[index] ?? 0)),
        where(input),
      ).toBe(true);
    }
  });

  it("rounding to par never reverses the direction: c > r is never a discount", () => {
    for (const input of inputs) {
      const { couponRate, discountRate } = unitsOf(input);
      const { pricing } = figuresOf(input).claims;
      const reversed =
        (couponRate > discountRate && pricing === "discount") ||
        (couponRate < discountRate && pricing === "premium");
      expect(reversed, where(input)).toBe(false);
    }
  });

  it("all nine branches occur", () => {
    const branches = new Set(inputs.map(branchOf));
    expect([...branches].sort()).toEqual([...everyBranch].sort());
  });

  it("I, PVM and V are rounded by the shared roundedUnits, once each", () => {
    const source = readFileSync(
      new URL("../../src/contracts/bond-valuation-calc.ts", import.meta.url),
      "utf8",
    );
    expect(source).toContain('import { fixed, roundedUnits } from "./exact-decimal.ts";');
    expect(source.match(/roundedUnits\(/gu)).toHaveLength(3);
    // t1: the coupon is exactly half a cent and rounds up, as roundedUnits does.
    const half = roundedUnits(1n, 2n);
    expect(cents(figuresOf(contrasts.halfCoupon.inputs).annualInterest)).toBe(half);
  });
});

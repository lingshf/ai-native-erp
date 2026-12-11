// FAMA-50 (D1149) AC 1: over 500 seeded random inputs of every size, the figures balance and stay
// in bounds: total capitalised + total expensed + Y = Is + Ig to the cent; the specific part
// capitalised is never negative (i × 12 ≤ rs); the general part capitalised never exceeds Ig; and
// a year with no capitalised month capitalises nothing. The checks read only the shown figures.
import {
  type BorrowingCostsFigures,
  type BorrowingCostsInput,
  calculateBorrowingCosts,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const cents = (amount: string) => {
  const [whole = "0", fraction = ""] = amount.split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
};
/** An amount from 0.01 to 999,999,999.99, spread over every order of magnitude. */
const amount = (next: Next) => twoPlaces(1n + next(10n ** (next(11n) + 1n) - 1n));
const percent = (next: Next, bound = 10_000n) => twoPlaces(next(bound + 1n));
const month = (next: Next, from: number, to: number) => from + Number(next(BigInt(to - from + 1)));

function randomPeriod(next: Next) {
  const start = month(next, 1, 12);
  const end = month(next, start, 12);
  const from = month(next, start, end);
  const interruption =
    next(3n) === 0n ? null : { from: String(from), to: String(month(next, from, end)) };
  return { start, end, interruption };
}

function randomInput(next: Next): BorrowingCostsInput {
  const { start, end, interruption } = randomPeriod(next);
  const rate = next(10_001n);
  const specific = {
    principal: next(4n) === 0n ? "0.00" : amount(next),
    rate: twoPlaces(rate),
    idleYield: twoPlaces(next(rate / 12n + 1n)),
  };
  return {
    start: String(start),
    end: String(end),
    interruption: interruption && { ...interruption, abnormal: next(2n) === 0n },
    specific,
    general: Array.from({ length: Number(next(4n)) }, () => ({
      principal: amount(next),
      rate: percent(next),
    })),
    expenditures: Array.from({ length: 1 + Number(next(5n)) }, () => ({
      month: String(month(next, start, end)),
      amount: amount(next),
    })),
  };
}

function figuresOf(input: BorrowingCostsInput): BorrowingCostsFigures {
  const result = calculateBorrowingCosts(input);
  if (result.status !== "calculated") throw new Error(JSON.stringify(input));
  return result;
}

function checkCase(input: BorrowingCostsInput) {
  const figures = figuresOf(input);
  const shown = (key: keyof BorrowingCostsFigures) => cents(String(figures[key]));
  expect(shown("totalCapitalised") + shown("totalExpensed") + shown("idleIncome")).toBe(
    shown("specificInterest") + shown("generalInterest"),
  );
  expect(shown("specificCapitalised")).toBeGreaterThanOrEqual(0n);
  expect(shown("generalCapitalised")).toBeLessThanOrEqual(shown("generalInterest"));
  if (figures.capitalisedMonths === 0) expect(figures.totalCapitalised).toBe("0.00");
  return figures;
}

describe("FA-25 balance and bounds", () => {
  it("hold over 500 random inputs", () => {
    const next = seededGenerator(50);
    const results = Array.from({ length: 500 }, () => checkCase(randomInput(next)));
    // Enough cases suspend months and reach the cap for the rules to be tested.
    expect(results.filter((figures) => figures.suspendedMonths.length > 0).length).toBeGreaterThan(
      10,
    );
    expect(results.filter((figures) => figures.claims.general === "capped").length).toBeGreaterThan(
      10,
    );
  });
});

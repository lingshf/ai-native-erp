// FAMA-81 (D1319) AC 1: over 20,000 seeded random inputs (seed 81, drawn as the PO's recompute
// script draws them) the page's result equals an independent oracle written from the task book's
// formulas with exact fractions of 1, each figure rounded once half away from zero, or the
// whole-set rule when N ≤ D. On every result: the claim is the oracle's (C against E, exactly);
// U and E move in opposite directions with k (E × U = r); grouped, C is at most 14 characters and
// E at most 12. Both directional claim values and the whole-set rule occur; `indifferent` is
// witnessed by the fixed case b, as the script notes random draws almost never reach it.
import {
  calculateShortTermFinancing as calculate,
  type ShortTermFinancingInput,
} from "@erp/core/contracts/short-term-financing";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";
import { below, grouped, oracleOf, percentOf } from "../support/short-term-financing.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 3n);
  return inRange(next, low, near < high ? near : high);
}

function randomInput(next: Next): ShortTermFinancingInput {
  return {
    discountRate: twoPlaces(pick(next, 1n, 9_999n)),
    discountDays: String(pick(next, 0n, 365n)),
    creditDays: String(pick(next, 1n, 365n)),
    loanRate: twoPlaces(pick(next, 1n, 10_000n)),
    compensatingBalance: twoPlaces(pick(next, 0n, 9_999n)),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: ShortTermFinancingInput) {
  const { extraDays, forgoCost, usableShare, effectiveLoanRate } = oracleOf(input);
  if (extraDays <= 0n)
    return { status: "invalid", issues: [{ path: [], code: "credit_not_after_discount" }] };
  const financing = below(effectiveLoanRate, forgoCost)
    ? "borrowToTakeDiscount"
    : below(forgoCost, effectiveLoanRate)
      ? "forgoDiscount"
      : "indifferent";
  return {
    status: "calculated",
    forgoCost: percentOf(forgoCost),
    usableShare: percentOf(usableShare),
    effectiveLoanRate: percentOf(effectiveLoanRate),
    claims: { financing },
  };
}

describe("MA-37 properties (seed 81, 20,000 inputs)", () => {
  const next = seededGenerator(81);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);

  it("every result equals the oracle: three figures rounded once, the claim, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("E is never below the nominal rate, and U is at most 100%", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated") continue;
      expect(Number(result.effectiveLoanRate), JSON.stringify(input)).toBeGreaterThanOrEqual(
        Number(input.loanRate),
      );
      expect(Number(result.usableShare)).toBeLessThanOrEqual(100);
    }
  });

  it("grouped, C ≤ 14 and E ≤ 12 characters", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      expect(grouped(result.forgoCost).length).toBeLessThanOrEqual(14);
      expect(grouped(result.effectiveLoanRate).length).toBeLessThanOrEqual(12);
    }
  });

  it("both directional claim values and the whole-set rule occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated" ? result.claims.financing : "rule",
      ),
    );
    for (const value of ["borrowToTakeDiscount", "forgoDiscount", "rule"])
      expect(seen.has(value), value).toBe(true);
  });
});

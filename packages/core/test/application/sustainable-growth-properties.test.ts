// FAMA-80 (D1316) AC 1: over 20,000 seeded random inputs (seed 80, drawn as the PO's recompute
// script draws them) the page's result equals an independent oracle written from the task book's
// formulas with exact fractions of 1, each figure rounded once half away from zero, or the
// whole-set rule when ROE × b ≥ 100%. On every result: the claim is the oracle's (gp ≤ g, then a
// required retention ≤ 100%); within implies the required retention is at most b (the fourth cell
// cannot occur); g is never negative; grouped, g is at most 21 characters and the required
// retention at most 13. All three claim values and the whole-set rule occur.
import {
  calculateSustainableGrowth as calculate,
  type SustainableGrowthInput,
} from "@erp/core/contracts/sustainable-growth";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";
import {
  atMost,
  type Fraction,
  grouped,
  oracleOf,
  percentOf,
  units,
} from "../support/sustainable-growth.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const ONE: Fraction = [1n, 1n];

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 4n);
  return inRange(next, low, near < high ? near : high);
}

function randomInput(next: Next): SustainableGrowthInput {
  return {
    profitMargin: twoPlaces(pick(next, 1n, 10_000n)),
    assetTurnover: twoPlaces(pick(next, 1n, 10_000n)),
    equityMultiplier: twoPlaces(pick(next, 100n, 10_000n)),
    retentionRatio: twoPlaces(pick(next, 0n, 10_000n)),
    plannedGrowth: twoPlaces(pick(next, 0n, 10_000n)),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: SustainableGrowthInput) {
  const { roe, x, growth, planned, required } = oracleOf(input);
  if (atMost(ONE, x))
    return { status: "invalid", issues: [{ path: [], code: "retained_roe_not_below_one" }] };
  const gap = atMost(planned, growth)
    ? "within"
    : atMost(required, ONE)
      ? "retentionCloses"
      : "retentionCannotClose";
  return {
    status: "calculated",
    returnOnEquity: percentOf(roe),
    sustainableGrowth: percentOf(growth),
    requiredRetention: percentOf(required),
    claims: { gap },
  };
}

describe("MA-36 properties (seed 80, 20,000 inputs)", () => {
  const next = seededGenerator(80);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);

  it("every result equals the oracle: three figures rounded once, the claim, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("within implies a required retention no higher than b, exactly and as shown", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated" || result.claims.gap !== "within") continue;
      const { required, retention } = oracleOf(input);
      expect(atMost(required, retention), JSON.stringify(input)).toBe(true);
      expect(units(result.requiredRetention) <= units(input.retentionRatio)).toBe(true);
    }
  });

  it("g is never negative; grouped, g ≤ 21 and the required retention ≤ 13 characters", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated") continue;
      expect(units(result.sustainableGrowth) >= 0n, JSON.stringify(input)).toBe(true);
      expect(grouped(result.sustainableGrowth).length).toBeLessThanOrEqual(21);
      expect(grouped(result.requiredRetention).length).toBeLessThanOrEqual(13);
    }
  });

  it("all three claim values and the whole-set rule occur", () => {
    const seen = new Set(
      results.map(([, result]) => (result.status === "calculated" ? result.claims.gap : "rule")),
    );
    expect([...seen].sort()).toEqual(["retentionCannotClose", "retentionCloses", "rule", "within"]);
  });
});

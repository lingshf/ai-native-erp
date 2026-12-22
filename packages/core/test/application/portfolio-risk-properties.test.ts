// FAMA-83 (D1322) AC 1 and 3: over 20,000 seeded random inputs (seed 83, in the style of the PO's
// recompute script: often an end of the range or near its low end) the page's result
// equals an independent oracle written from the task book's formulas with exact fractions of 1,
// Rp and σ̄ rounded once half away from zero and σp found by bisection on its square, never a
// square root. On every result: the variance is never negative; shown σp ≤ shown σ̄; every result
// is at most 6 characters; noReduction exactly when ρ = 1 or one weighted risk is 0. All three
// claim values occur.
import {
  calculatePortfolioRisk as calculate,
  type PortfolioRiskInput,
} from "@erp/core/contracts/portfolio-risk";
import { describe, expect, it } from "vitest";
import { below, oracleOf, percentOf, rootPercentOf, same } from "../support/portfolio-risk.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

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

const signed = (hundredths: bigint) =>
  hundredths < 0n ? `-${twoPlaces(-hundredths)}` : twoPlaces(hundredths);

function randomInput(next: Next): PortfolioRiskInput {
  const percent = () => twoPlaces(pick(next, 0n, 10_000n));
  return {
    returnA: percent(),
    stdDevA: percent(),
    returnB: percent(),
    stdDevB: percent(),
    weightA: percent(),
    correlation: signed(pick(next, -100n, 100n)),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: PortfolioRiskInput) {
  const { weightB, portfolioReturn, variance, weightedStdDev, stdDevs } = oracleOf(input);
  const square = ([n, d]: readonly [bigint, bigint]) => [n * n, d * d] as const;
  const diversification = same(variance, square(weightedStdDev))
    ? "noReduction"
    : stdDevs.every((stdDev) => below(variance, square(stdDev)))
      ? "belowLowerAsset"
      : "belowWeightedAverage";
  return {
    status: "calculated",
    weightB: percentOf(weightB),
    portfolioReturn: percentOf(portfolioReturn),
    portfolioStdDev: rootPercentOf(variance),
    weightedStdDev: percentOf(weightedStdDev),
    claims: { diversification },
  };
}

describe("MA-38 properties (seed 83, 20,000 inputs)", () => {
  const next = seededGenerator(83);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);

  it("every result equals the oracle: four figures rounded once and the claim", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("the variance is never negative and shown σp is never above shown σ̄", () => {
    for (const [input, result] of results) {
      expect(oracleOf(input).variance[0] >= 0n, JSON.stringify(input)).toBe(true);
      if (result.status !== "calculated") throw new Error("expected figures");
      const hundredths = (text: string) => BigInt(text.replace(".", ""));
      expect(hundredths(result.portfolioStdDev) <= hundredths(result.weightedStdDev)).toBe(true);
    }
  });

  it("every result is at most 6 characters", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      for (const value of [
        result.weightB,
        result.portfolioReturn,
        result.portfolioStdDev,
        result.weightedStdDev,
      ])
        expect(value.length).toBeLessThanOrEqual(6);
    }
  });

  it("noReduction exactly when ρ = 1 or one weighted risk is 0", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated") continue;
      const { rho, product } = oracleOf(input);
      expect(result.claims.diversification === "noReduction", JSON.stringify(input)).toBe(
        rho === 100n || product === 0n,
      );
    }
  });

  it("all three claim values occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated" ? result.claims.diversification : "fieldIssues",
      ),
    );
    expect([...seen].sort()).toEqual(["belowLowerAsset", "belowWeightedAverage", "noReduction"]);
  });
});

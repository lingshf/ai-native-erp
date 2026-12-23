// FAMA-87 (D1332) AC 1: over 4,000 seeded random inputs (seed 87, drawn as the PO's recompute
// script draws them: an end of the range now and then, otherwise skewed towards the low end; about
// 10% with p = 2v, twice the script's share, so that this generator reaches tie/fragile too) the
// page's result equals an independent oracle written from the task book's formulas with exact
// fractions, or the first whole-set rule broken. On every result: each exact break-even value put
// back gives an NPV of exactly 0; the exact change × the exact coefficient is −1; price is the
// most sensitive; volume and unit variable cost rank as m and v compare; every figure is within
// the task book's widths (宽度). All six claim pairs and both rules occur.
import {
  calculateProjectSensitivity as calculate,
  type ProjectSensitivityInput,
} from "@erp/core/contracts/project-sensitivity";
import { describe, expect, it } from "vitest";
import {
  type Fraction,
  grouped,
  npvOf,
  oracleOf,
  projectOf,
  sensitivityOf,
  variables,
  withValue,
} from "../support/project-sensitivity.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 4_000;
const LARGE_AMOUNT = 999_999_999n;
const UNIT_AMOUNT = 999_999n;
const CUBE = 1_000_000n;

/** A value from `low` to `high`: 5% each end, otherwise low + (high − low) × u³. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  const u = next(CUBE + 1n);
  return low + ((high - low) * u * u * u) / CUBE ** 3n;
}

function randomInput(next: Next): ProjectSensitivityInput {
  const cost = pick(next, 1n, UNIT_AMOUNT);
  const roll = next(100n);
  const above = cost + pick(next, 1n, UNIT_AMOUNT);
  const price =
    roll < 10n && 2n * cost <= UNIT_AMOUNT
      ? 2n * cost
      : roll < 80n
        ? above < UNIT_AMOUNT
          ? above
          : UNIT_AMOUNT
        : pick(next, 1n, UNIT_AMOUNT);
  return {
    investment: twoPlaces(pick(next, 1n, LARGE_AMOUNT)),
    life: String(1n + next(10n)),
    volume: String(pick(next, 1n, 99_999n)),
    price: twoPlaces(price),
    unitVariableCost: twoPlaces(cost),
    fixedCost: twoPlaces(pick(next, 1n, LARGE_AMOUNT)),
    taxRate: twoPlaces(pick(next, 0n, 9_999n)),
    discountRate: twoPlaces(pick(next, 1n, 9_999n)),
  };
}

const ZERO: Fraction = [0n, 1n];
/** "-20.72" → -2072n and "3.7908" → 37908n: a fixed-place figure in units of its last place. */
const unitsOf = (text: string) => BigInt(text.replace(".", ""));
const size = (value: bigint) => (value < 0n ? -value : value);

/** Grouped, the widest each figure may be (D1332 宽度). */
const widths = {
  netPresentValue: 13,
  presentValue: 14,
  operatingCashFlow: 14,
  npvAtTenPercent: 17,
  change: 8,
  coefficient: 9,
  breakEven: { price: 10, volume: 12, unitVariableCost: 10, fixedCost: 14, investment: 14 },
};

describe("MA-40 properties (seed 87, 4,000 inputs)", () => {
  const next = seededGenerator(87);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every result equals the oracle: the figures, both tables and the claims, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(oracleOf(input));
  });

  it("each exact break-even gives an NPV of exactly 0, and change × coefficient = −1", () => {
    for (const [input] of calculated) {
      const project = projectOf(input);
      const { rows } = sensitivityOf(project);
      for (const variable of variables) {
        const { breakEven, change, coefficient } = rows[variable];
        const atBreakEven = npvOf(project, withValue(project.values, variable, breakEven));
        expect(atBreakEven, `${variable} ${JSON.stringify(input)}`).toEqual(ZERO);
        const [[a, b], [c, d]] = [change, coefficient];
        expect(a * c, `${variable} ${JSON.stringify(input)}`).toBe(-b * d);
      }
    }
  });

  it("price is the most sensitive; volume and unit variable cost rank as m and v compare", () => {
    for (const [input, result] of calculated) {
      const sizes = variables.map((variable) =>
        size(unitsOf(result.variables[variable].coefficient)),
      );
      const [price = 0n, ...others] = sizes;
      for (const other of others)
        expect(price, JSON.stringify(input)).toBeGreaterThanOrEqual(other);
      const [p, v] = [unitsOf(input.price), unitsOf(input.unitVariableCost)];
      const m = p - v;
      expect(result.claims.runnerUp, JSON.stringify(input)).toBe(
        m === v ? "tie" : m > v ? "volume" : "unitVariableCost",
      );
    }
  });

  it("every figure is within the task book's widths, grouped", () => {
    for (const [input, result] of calculated) {
      const what = JSON.stringify(input);
      expect(grouped(result.netPresentValue).length, what).toBeLessThanOrEqual(
        widths.netPresentValue,
      );
      expect(grouped(result.presentValue).length, what).toBeLessThanOrEqual(widths.presentValue);
      expect(grouped(result.operatingCashFlow).length, what).toBeLessThanOrEqual(
        widths.operatingCashFlow,
      );
      expect(result.annuityFactor, what).toHaveLength(6);
      expect(unitsOf(result.annuityFactor), what).toBeGreaterThanOrEqual(5_000n);
      expect(unitsOf(result.annuityFactor), what).toBeLessThanOrEqual(99_945n);
      for (const variable of variables) {
        const row = result.variables[variable];
        expect(grouped(row.breakEven).length, what).toBeLessThanOrEqual(widths.breakEven[variable]);
        expect(grouped(row.npvAtTenPercent).length, what).toBeLessThanOrEqual(
          widths.npvAtTenPercent,
        );
        expect(row.change.length, what).toBeLessThanOrEqual(widths.change);
        expect(row.coefficient.length, what).toBeLessThanOrEqual(widths.coefficient);
      }
    }
  });

  it("all six claim pairs and both whole-set rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.runnerUp}/${result.claims.adverseTen.kind}`
          : result.issues.map(({ code }) => code).join(),
      ),
    );
    expect([...seen].sort()).toEqual([
      "npv_not_positive",
      "sensitivity_out_of_range",
      "tie/fragile",
      "tie/robust",
      "unitVariableCost/fragile",
      "unitVariableCost/robust",
      "volume/fragile",
      "volume/robust",
    ]);
  });
});

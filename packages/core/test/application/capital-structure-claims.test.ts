// FAMA-99 (D1365) AC 3: the claims module judges best plan, tie and leverage gain on exact
// fractions, where values tie or differ only beyond any display (the random inputs are in
// capital-structure-properties.test.ts).
import { describe, expect, it } from "vitest";
import { capitalStructureClaims } from "../../src/contracts/capital-structure-claims.ts";

const planNames = ["plan1", "plan2", "plan3"] as const;

describe("MA-46 claims on exact values", () => {
  /** A plan's debt and enterprise value `value ÷ below`, in cents. */
  type Basis = readonly [debt: bigint, value: bigint, below?: bigint];
  const basis = ([debt, value, below = 1n]: Basis) => ({
    debt,
    enterpriseValue: { numerator: value, denominator: below },
  });
  const decide = ([plan1, plan2, plan3]: readonly [Basis, Basis, Basis]) =>
    capitalStructureClaims({ plan1: basis(plan1), plan2: basis(plan2), plan3: basis(plan3) });
  const third = 333_333_333n;
  const billion = 1_000_000_000n;

  it.each([
    [
      "three equal values",
      [
        [0n, 5n],
        [1n, 5n],
        [2n, 5n],
      ],
      planNames,
      "tie",
      "none",
    ],
    [
      "two least-debt plans",
      [
        [0n, 5n],
        [0n, 7n],
        [9n, 6n],
      ],
      ["plan2"],
      "plan2",
      "none",
    ],
    [
      "a tie above the base",
      [
        [0n, 1n],
        [5n, 2n],
        [9n, 2n],
      ],
      ["plan2", "plan3"],
      "tie",
      "adds",
    ],
    [
      "the base plan ties",
      [
        [3n, 4n],
        [5n, 4n],
        [7n, 1n],
      ],
      ["plan1", "plan2"],
      "tie",
      "none",
    ],
    [
      "values apart only beyond any display",
      [
        [0n, 1n, 3n],
        [5n, third, billion],
        [9n, 0n],
      ],
      ["plan1"],
      "plan1",
      "none",
    ],
    [
      "the most-debt plan ahead only beyond any display",
      [
        [0n, third, billion],
        [5n, 0n],
        [9n, 1n, 3n],
      ],
      ["plan3"],
      "plan3",
      "adds",
    ],
  ] as const)("%s", (_, bases, bestPlans, best, leverage) => {
    const decision = decide(bases);
    expect(decision.claims).toEqual({ best, leverage });
    expect(decision.bestPlans).toEqual(bestPlans);
  });

  it("the gain is exact: 1 above a tied base, 1 ÷ 3,000,000,000 beyond any display", () => {
    const gainOf = (...bases: [Basis, Basis, Basis]) => {
      const { numerator, denominator } = decide(bases).leverageGain;
      return [numerator, denominator];
    };
    expect(gainOf([0n, 1n], [5n, 2n], [9n, 2n])).toEqual([1n, 1n]);
    expect(gainOf([0n, third, billion], [5n, 0n], [9n, 1n, 3n])).toEqual([1n, 3n * billion]);
  });
});

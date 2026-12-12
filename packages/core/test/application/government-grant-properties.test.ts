// FAMA-52 (D1173) AC 1: over seeded random inputs, large and down to a few cents, every column adds
// up to its spread amount, the two methods' totals are equal, a year's difference is at most two
// cents, the gross net is never below −0.01, the net method never negative, and the combinations
// the task book calls unreachable never occur.
import {
  calculateGovernmentGrant,
  type GovernmentGrantFigures,
  type GovernmentGrantInput,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const cents = (amount: string) => BigInt(amount.replace(".", ""));
const sum = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);

/** A valid input whose cost is below `ceiling` cents: R < C and 1 ≤ G ≤ C − R. */
function randomInput(next: Next, ceiling: bigint): GovernmentGrantInput {
  const cost = 2n + next(ceiling - 2n);
  const residual = next(cost - 1n);
  const grant = 1n + next(cost - residual);
  return {
    cost: twoPlaces(cost),
    residual: twoPlaces(residual),
    life: String(1n + next(50n)),
    grant: twoPlaces(grant),
  };
}

function figuresOf(input: GovernmentGrantInput): GovernmentGrantFigures {
  const result = calculateGovernmentGrant(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

function checkCase(input: GovernmentGrantInput) {
  const { schedule, totals, claims } = figuresOf(input);
  const of = (key: keyof (typeof schedule)[number]) => schedule.map((row) => cents(`${row[key]}`));
  const depreciable = cents(input.cost) - cents(input.residual);
  expect(sum(of("grossDepreciation"))).toBe(depreciable);
  expect(sum(of("release"))).toBe(cents(input.grant));
  expect(sum(of("netDepreciation"))).toBe(depreciable - cents(input.grant));
  expect(totals.grossNet).toBe(totals.netDepreciation);
  expect(totals.difference).toBe("0.00");
  for (const difference of of("difference")) expect(difference * difference <= 4n).toBe(true);
  for (const net of of("grossNet")) expect(net >= -1n).toBe(true);
  for (const net of of("netDepreciation")) expect(net >= 0n).toBe(true);
  if (claims.coverage === "full") expect(claims.effect).toBe("sameEveryYear");
  if (claims.grossNegative === "rounding") expect(claims.effect).toBe("roundingOnly");
  return claims;
}

describe("FA-26 schedule and claims", () => {
  it("hold over 500 random inputs up to 999,999,999.99", () => {
    const next = seededGenerator(52);
    const claims = Array.from({ length: 500 }, () => checkCase(randomInput(next, 10n ** 11n)));
    expect(claims.filter(({ effect }) => effect === "roundingOnly").length).toBeGreaterThan(100);
  });

  it("hold over 500 random inputs of at most 1.00, where negatives occur", () => {
    const next = seededGenerator(5201);
    const claims = Array.from({ length: 500 }, () => checkCase(randomInput(next, 101n)));
    expect(
      claims.filter(({ grossNegative }) => grossNegative === "rounding").length,
    ).toBeGreaterThan(10);
  });
});

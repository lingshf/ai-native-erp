// FAMA-54 (D1183) AC 1–2: over 20,000 seeded random inputs (seed 54, as the PO's recomputation),
// the depreciation adds up to the cumulative-rounding spread of C − R, every year's cumulative
// difference is FV_k − CA_k, a year's difference stays within −999,999,999.99 to
// 1,499,999,999.98, and `fvLower` with no fall never occurs.
import {
  calculateInvestmentProperty,
  type InvestmentPropertyFigures,
  type InvestmentPropertyInput,
  investmentPropertyForm,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const AMOUNT_CAP = 10n ** 11n;
const cents = (amount: string) => BigInt(amount.replace(".", ""));
const sum = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);
/** round(numerator / denominator), half away from zero, for a non-negative numerator. */
const rounded = (numerator: bigint, denominator: bigint) =>
  (2n * numerator + denominator) / (2n * denominator);

/** A valid input: 0 ≤ R < C, 1 ≤ m ≤ min(n, 10), each FV from 0 to the cap. */
function randomInput(next: Next): InvestmentPropertyInput {
  const cost = 1n + next(AMOUNT_CAP - 1n);
  const life = 1n + next(50n);
  const years = 1n + next(life < 10n ? life : 10n);
  return {
    cost: twoPlaces(cost),
    residual: twoPlaces(next(cost)),
    life: String(life),
    fairValues: Array.from({ length: Number(years) }, () => twoPlaces(next(AMOUNT_CAP))),
  };
}

function figuresOf(input: InvestmentPropertyInput): InvestmentPropertyFigures {
  const result = calculateInvestmentProperty(investmentPropertyForm(input));
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

function checkCase(input: InvestmentPropertyInput) {
  const { schedule, totals, end, claims } = figuresOf(input);
  const of = (key: "costDepreciation" | "difference") => schedule.map((row) => cents(row[key]));
  const depreciable = cents(input.cost) - cents(input.residual);
  const m = BigInt(schedule.length);
  expect(sum(of("costDepreciation"))).toBe(rounded(m * depreciable, BigInt(input.life)));
  for (const row of schedule) {
    expect(cents(row.cumulative)).toBe(cents(row.fairValue) - cents(row.costCarrying));
  }
  for (const difference of of("difference")) {
    expect(difference >= -99_999_999_999n && difference <= 149_999_999_998n).toBe(true);
  }
  expect(cents(totals.difference)).toBe(cents(end.fairValue) - cents(end.costCarrying));
  expect(`${claims.cumulative} ${claims.fvLoss}`).not.toBe("fvLower none");
  return claims;
}

describe("FA-27 schedule and claims", () => {
  it("hold over 20,000 random inputs up to 999,999,999.99", () => {
    const next = seededGenerator(54);
    const combos = new Set(
      Array.from({ length: 20_000 }, () => {
        const claims = checkCase(randomInput(next));
        return `${claims.cumulative} ${claims.fvLoss}`;
      }),
    );
    expect([...combos].sort()).toEqual(["fvHigher none", "fvHigher some", "fvLower some"]);
  });
});

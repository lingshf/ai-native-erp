// FAMA-48 (D1141) AC 1: over 500 seeded random valid inputs of every mode, up to case 11's size: the
// population E is the exact expected value rounded once, any E lies within the outcomes (or the
// range), C never exceeds E, equals it when n = 0 or r = 0 and never grows with more years, the
// interest is C × r to the cent (0 when n = 0), the asset is at most both R and C, and only a
// recognised provision is measured.
import { describe, expect, it } from "vitest";
import {
  calculateProvision,
  type ProvisionFigures,
  type ProvisionInput,
} from "@erp/core/contracts/provisions";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const MAX_CENTS = 99_999_999_999n;
const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** Probabilities of 1–5 rows in hundredths of a percent, adding up to exactly 100%. */
function probabilities(next: Next): bigint[] {
  const rows = Number(next(5n)) + 1;
  const cuts = Array.from({ length: rows - 1 }, () => next(10_001n)).sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return [...cuts, 10_000n].map((cut, index) => cut - (index ? (cuts[index - 1] ?? 0n) : 0n));
}

function randomInput(next: Next): ProvisionInput {
  const amount = () => twoPlaces(next(MAX_CENTS + 1n));
  const common = {
    likelihood: twoPlaces(next(10_001n)),
    years: String(next(31n)),
    rate: twoPlaces(next(10_001n)),
    reimbursement: amount(),
    reimbursementCertainty: twoPlaces(next(10_001n)),
  };
  const kind = next(3n);
  if (kind === 2n) {
    const [low, high] = [amount(), amount()].sort((a, b) => (cents(a) < cents(b) ? -1 : 1));
    return { ...common, mode: "range", low: low ?? "0.00", high: high ?? "0.00" };
  }
  const outcomes = probabilities(next).map((p) => ({
    amount: amount(),
    probability: twoPlaces(p),
  }));
  return { ...common, mode: kind === 0n ? "population" : "single", outcomes };
}

/** The smallest and largest amount E may take for this input. */
function bounds(input: ProvisionInput): [bigint, bigint] {
  const amounts =
    input.mode === "range" ? [input.low, input.high] : input.outcomes.map((row) => row.amount);
  const values = amounts.map(cents);
  return [values.reduce((a, b) => (b < a ? b : a)), values.reduce((a, b) => (b > a ? b : a))];
}

/** Σ amount × probability, rounded once half away from zero (every term is positive). */
function expectedValue(input: ProvisionInput): bigint {
  if (input.mode === "range") throw new Error("outcomes expected");
  const weighted = input.outcomes.reduce(
    (sum, row) => sum + cents(row.amount) * cents(row.probability),
    0n,
  );
  return (weighted * 2n + 10_000n) / 20_000n;
}

function figuresOf(input: ProvisionInput): ProvisionFigures | undefined {
  const result = calculateProvision(input);
  if (result.status === "fieldIssues") throw new Error(JSON.stringify(result.issues));
  return result.status === "calculated" ? result : undefined;
}

function checkMeasurement(input: ProvisionInput, figures: ProvisionFigures) {
  const [estimate, carrying] = [cents(figures.bestEstimate), cents(figures.carrying)];
  const asset = cents(figures.reimbursementAsset);
  expect(carrying <= estimate).toBe(true);
  if (input.years === "0" || cents(input.rate) === 0n) expect(carrying).toBe(estimate);
  expect(asset <= carrying && asset <= cents(input.reimbursement)).toBe(true);
  const interest = (carrying * cents(input.rate) * 2n + 10_000n) / 20_000n;
  expect(cents(figures.firstYearInterest)).toBe(input.years === "0" ? 0n : interest);
  if (input.years !== "30") {
    const later = figuresOf({ ...input, years: String(Number(input.years) + 1) });
    expect(later && cents(later.carrying) <= carrying).toBe(true);
  }
}

describe("FA-24 measurement", () => {
  it("over 500 random inputs: E within bounds, C ≤ E, A ≤ min(R, C), interest C × r", () => {
    const next = seededGenerator(48);
    let measured = 0;
    for (let n = 0; n < 500; n += 1) {
      const input = randomInput(next);
      const figures = figuresOf(input);
      if (!figures) continue;
      const [low, high] = bounds(input);
      const estimate = cents(figures.bestEstimate);
      expect(estimate >= low && estimate <= high).toBe(true);
      if (input.mode === "population") expect(estimate).toBe(expectedValue(input));
      if (figures.classification !== "recognise") {
        expect([figures.carrying, figures.firstYearInterest, figures.reimbursementAsset]).toEqual([
          "0.00",
          "0.00",
          "0.00",
        ]);
        continue;
      }
      checkMeasurement(input, figures);
      measured += 1;
    }
    expect(measured).toBeGreaterThan(100);
  });
});

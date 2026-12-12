// FAMA-51 (D1166) AC 1: over 500 seeded random inputs of 2–12 periods, the line passes through
// both points (y0 at x high is y high, at x low y low, each rounded once), the forecast claim
// follows x0's place in [x low, x high], and the combinations the task book calls unreachable
// never occur: a negative b always comes with a positive a.
import {
  calculateHighLow,
  type HighLowFigures,
  type HighLowInput,
  type HighLowRow,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
/** A number below 10^(1–9) or 10^(1–11) cents, spread over every order of magnitude. */
const spread = (next: Next, digits: bigint) => next(10n ** (1n + next(digits)));

function randomRows(next: Next): HighLowRow[] {
  const length = 2 + Number(next(11n));
  const rows = Array.from({ length }, () => ({
    activity: String(spread(next, 9n)),
    cost: twoPlaces(spread(next, 11n)),
  }));
  return rows;
}

function figuresOf(input: HighLowInput): HighLowFigures | undefined {
  const result = calculateHighLow(input);
  return result.status === "calculated" ? result : undefined;
}

/** y0 at an observed point's own activity is that point's cost, exactly. */
function checkThroughPoints(rows: HighLowRow[], figures: HighLowFigures) {
  for (const point of [figures.high, figures.low]) {
    const at = figuresOf({ rows, forecast: point.activity });
    expect(at?.forecastCost).toBe(point.cost);
    expect(at?.claims.prediction).toBe("withinRange");
  }
}

function checkCase(next: Next) {
  const rows = randomRows(next);
  const figures = figuresOf({ rows, forecast: null });
  if (!figures) return undefined;
  checkThroughPoints(rows, figures);
  const { variable, fixed } = figures.claims;
  if (variable === "negative" || variable === "negativeRoundsToZero") {
    expect(fixed).toBe("positive");
  }
  if (fixed === "zero") expect(["positive", "positiveRoundsToZero", "zero"]).toContain(variable);
  const beyond = String(BigInt(figures.high.activity) + 1n);
  if (beyond.length < 10) {
    expect(figuresOf({ rows, forecast: beyond })?.claims.prediction).toBe("outsideRange");
  }
  return figures;
}

describe("MA-21 line and claims", () => {
  it("hold over 500 random inputs", () => {
    const next = seededGenerator(51);
    const results = Array.from({ length: 500 }, () => checkCase(next)).filter(Boolean);
    // Enough cases are calculated, and both signs of b occur, for the rules to be tested.
    expect(results.length).toBeGreaterThan(400);
    const negative = results.filter((figures) => figures?.claims.variable === "negative");
    expect(negative.length).toBeGreaterThan(50);
  });
});

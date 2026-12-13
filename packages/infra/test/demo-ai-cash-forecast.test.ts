import { aiInterpretLimits, type CashForecastContext } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { seededForecastContexts, widestForecastContext } from "./support/cash-forecast-contexts.ts";
import { cashForecastAnswerCases } from "./support/demo-answer-cases-cash-forecast.ts";

// FG27-A (D1185 ④, D990): every `cashForecast` demo answer fits 1200 characters — by the answer's
// structure, at the widest context the reader can build, and on 500 seeded in-range forecasts.
const modes = (["zh", "en"] as const).flatMap((language) =>
  [true, false].map((teaching) => ({ language, teaching })),
);
const answersOf = (context: CashForecastContext) =>
  modes.map((mode) => demoInterpretAnswer({ ...context, ...mode }));
const WIDEST_AMOUNT = "-9999999999.9999";

/** Every amount at its widest text and every count at its widest, keys and claims unchanged. */
function structurallyWidest(context: CashForecastContext): CashForecastContext {
  const flows = { inflow: WIDEST_AMOUNT, outflow: WIDEST_AMOUNT };
  return {
    ...context,
    assumptions: { ...context.assumptions, weeks: 13, arDelay: 90, apDelay: 90 },
    opening: WIDEST_AMOUNT,
    ...{ unscheduled: flows, excluded: flows, beyond: flows },
    claims: {
      gap: { kind: "some", firstWeek: 13, balance: WIDEST_AMOUNT, weeks: 13 },
      lowest: { week: 13, balance: WIDEST_AMOUNT },
      omitted: "some",
    },
  };
}

describe("cashForecast demo answers fit the interpret answer limit (D990)", () => {
  it("bounds the answer by its structure: every slot at its widest text", () => {
    for (const overdue of ["firstWeek", "exclude"] as const) {
      const base = widestForecastContext();
      const context = structurallyWidest({
        ...base,
        assumptions: { ...base.assumptions, overdue },
      });
      for (const text of answersOf(context))
        expect(text.length, text).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
  });

  it("fits at the widest reachable context, which names all six outside amounts", () => {
    const context = widestForecastContext();
    expect(context.claims).toMatchObject({ lowest: { week: 13 }, omitted: "some" });
    expect(context.claims.gap).toMatchObject({ kind: "some", weeks: 13 });
    for (const text of answersOf(context)) {
      expect(text.length, text).toBeLessThanOrEqual(aiInterpretLimits.answer);
      expect(text.split(WIDEST_AMOUNT.replace("-", "")).length - 1).toBeGreaterThanOrEqual(6);
    }
  });

  it("fits on 500 seeded in-range forecasts", () => {
    const samples = seededForecastContexts(2706, 500);
    expect(samples).toHaveLength(500);
    for (const { index, context } of samples)
      for (const text of answersOf(context))
        expect(text.length, `seed 2706 #${index}`).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });
});

describe("cashForecast demo answer wording (D1185 ②)", () => {
  const [quiet, short] = cashForecastAnswerCases.map(
    ({ context }) => context as CashForecastContext,
  );

  it("says what a forecast is first, then opening, lowest, gap and omitted, in that order", () => {
    const text = demoInterpretAnswer({ ...short!, language: "en", teaching: false });
    const order = [
      "not an actual balance",
      "Opening cash",
      "lowest week-end",
      "below zero",
      "Not in the weeks",
    ];
    const positions = order.map((phrase) => text.indexOf(phrase));
    expect(positions.every((at) => at >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("claims no gap and no omitted amount when the claims say none", () => {
    const text = demoInterpretAnswer({ ...quiet!, language: "en", teaching: true });
    expect(text).toContain("no week ends below zero");
    expect(text).not.toContain("Not in the weeks");
    expect(text).toContain("Accounting principles");
  });

  it("does not walk through the weeks", () => {
    const context = widestForecastContext();
    for (const text of answersOf(context))
      for (const { from, to } of context.weeks)
        expect(text).not.toMatch(new RegExp(`${from}|${to}`));
  });
});

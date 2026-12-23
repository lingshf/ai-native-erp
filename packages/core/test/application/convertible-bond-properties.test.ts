// FAMA-85 (D1327) AC 1 and 3: over 20,000 seeded random inputs (seed 85, as the PO's recompute
// script draws them: often an end of the range or near its low end) the page's result equals an
// independent oracle written from the task book's formulas with exact fractions — every year-end
// value rounded once to cents, the rate of return as the least hundredth of a percent whose upper
// half point has a negative exact net present value — or the first whole-set rule broken. On every
// result: the floor value is the larger of the two values; the investor receives the conversion
// value only when it is above the call price; the investor's cash flows change sign exactly once;
// every figure is within the task book's widths. All six claim pairs and all four rules occur, and
// MA-6's bisection narrows its interval within 31 halvings.
import {
  calculateConvertibleBondFinancing as calculate,
  type ConvertibleBondFinancingFigures,
  type ConvertibleBondFinancingInput,
} from "@erp/core/contracts/convertible-bond";
import { describe, expect, it } from "vitest";
import { grouped, oracleOf, units } from "../support/convertible-bond.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const AMOUNT = 99_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** A value from `low` to `high` that often lands on either end or near the low one. */
function pick(next: Next, low: bigint, high: bigint) {
  const roll = next(20n);
  if (roll < 2n) return roll === 0n ? low : high;
  if (roll >= 11n) return inRange(next, low, high);
  const near = low + 10n ** inRange(next, 1n, 3n);
  return inRange(next, low, near < high ? near : high);
}

function randomInput(next: Next): ConvertibleBondFinancingInput {
  const amount = () => twoPlaces(pick(next, 1n, AMOUNT));
  const percent = (low: bigint) => twoPlaces(pick(next, low, 9_999n));
  const whole = (high: bigint) => String(pick(next, 1n, high));
  return {
    faceValue: amount(),
    issuePrice: amount(),
    couponRate: percent(0n),
    term: whole(10n),
    conversionRatio: whole(10_000n),
    sharePrice: amount(),
    growthRate: percent(0n),
    callYear: whole(10n),
    callPrice: amount(),
    straightRate: percent(1n),
    taxRate: percent(0n),
    equityCost: percent(1n),
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: ConvertibleBondFinancingInput) {
  const oracle = oracleOf(input);
  if ("rule" in oracle) return { status: "invalid", issues: [{ path: [], code: oracle.rule }] };
  const years = oracle.years.map(([year, straight, conversion, floor]) => ({
    year,
    straightValue: twoPlaces(straight),
    conversionValue: twoPlaces(conversion),
    floorValue: twoPlaces(floor),
  }));
  const call = years[years.length - 1] as (typeof years)[number];
  return {
    status: "calculated",
    coupon: twoPlaces(oracle.coupon),
    straightValueAtCall: call.straightValue,
    conversionValueAtCall: call.conversionValue,
    floorValueAtCall: call.floorValue,
    investorReceives: twoPlaces(oracle.receives),
    preTaxCost: twoPlaces(oracle.preTaxCost),
    preTaxEquityCost: twoPlaces(oracle.preTaxEquityCost),
    years,
    claims: oracle.claims,
  };
}

/** The investor's series as the page shows it: −P, the coupons, the last with X added. */
function shownFlows(input: ConvertibleBondFinancingInput, result: ConvertibleBondFinancingFigures) {
  const coupons = Array.from({ length: Number(input.callYear) }, () => units(result.coupon));
  coupons[coupons.length - 1] = units(result.coupon) + units(result.investorReceives);
  return [-units(input.issuePrice), ...coupons];
}

const signChanges = (series: readonly bigint[]) => {
  const signs = series.filter((value) => value !== 0n).map((value) => value > 0n);
  return signs.slice(1).filter((positive, index) => positive !== signs[index]).length;
};

/** Grouped, the widest each figure may be (D1327 宽度). */
const widths = { straight: 13, conversion: 21, coupon: 10, equity: 9, cost: 7 };

describe("MA-39 properties (seed 85, 20,000 inputs)", () => {
  const next = seededGenerator(85);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);
  const calculated = results.flatMap(([input, result]) =>
    result.status === "calculated" ? [[input, result] as const] : [],
  );

  it("every result equals the oracle: the figures, the year table and the claims, or the rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("the floor value is the larger of the two; X is CV_k only when it is above C", () => {
    for (const [input, result] of calculated) {
      for (const row of result.years) {
        const [straight, conversion] = [units(row.straightValue), units(row.conversionValue)];
        const larger = straight >= conversion ? straight : conversion;
        expect(units(row.floorValue), JSON.stringify(input)).toBe(larger);
      }
      const converts = units(result.conversionValueAtCall) > units(input.callPrice);
      expect(result.investorReceives).toBe(
        converts ? result.conversionValueAtCall : twoPlaces(units(input.callPrice)),
      );
      expect(result.claims.conversion).toBe(converts ? "convert" : "redeem");
    }
  });

  it("the investor's cash flows change sign exactly once", () => {
    for (const [input, result] of calculated)
      expect(signChanges(shownFlows(input, result)), JSON.stringify(input)).toBe(1);
  });

  it("every figure is within the task book's widths, grouped", () => {
    for (const [, result] of calculated) {
      for (const row of result.years) {
        expect(grouped(row.straightValue).length).toBeLessThanOrEqual(widths.straight);
        expect(grouped(row.conversionValue).length).toBeLessThanOrEqual(widths.conversion);
        expect(grouped(row.floorValue).length).toBeLessThanOrEqual(widths.conversion);
      }
      expect(grouped(result.coupon).length).toBeLessThanOrEqual(widths.coupon);
      expect(result.preTaxEquityCost.length).toBeLessThanOrEqual(widths.equity);
      expect(result.preTaxCost.length).toBeLessThanOrEqual(widths.cost);
    }
  });

  it("all six claim pairs and all four whole-set rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.claims.range}/${result.claims.conversion}`
          : result.issues.map(({ code }) => code).join(),
      ),
    );
    expect([...seen].sort()).toEqual([
      "call_after_term",
      "irr_not_positive",
      "irr_out_of_range",
      "range_empty",
      "tooHigh/convert",
      "tooHigh/redeem",
      "tooLow/convert",
      "tooLow/redeem",
      "within/convert",
      "within/redeem",
    ]);
  });

  it("MA-6's bisection on [−99%, 1,000%] narrows below 10⁻⁸ within 31 halvings", () => {
    // In units of 10⁻¹⁰: the interval is 1.099 × 10¹¹ wide and stops once narrower than 100.
    let width = 109_900_000_000n;
    let halvings = 0;
    while (width >= 100n) {
      width = (width + 1n) / 2n;
      halvings += 1;
    }
    expect(halvings).toBe(31);
  });
});

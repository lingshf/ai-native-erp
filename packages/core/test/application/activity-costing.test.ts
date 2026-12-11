import { describe, expect, it } from "vitest";
import {
  activityCostingExtremes,
  activityCostingTotals,
  calculateActivityCosting,
  type ActivityCostingFigures,
  type ActivityCostingInputs,
} from "@erp/core/contracts/activity-costing";
import { interpretInstruction } from "@erp/core/application";
import { ma7ActivityCosting as ma7, ma7RoundingFixture } from "@erp/core/textbook";

// FAMA-15 (MA-7, D923): activity-based costing against the labour-hour rate, exactly.
const inputs: ActivityCostingInputs = ma7.inputs;
const figures = (value: ActivityCostingInputs): ActivityCostingFigures => {
  const result = calculateActivityCosting(value);
  if (result.status !== "value") throw new Error(JSON.stringify(result.issues));
  return result;
};
const issues = (value: ActivityCostingInputs) => {
  const result = calculateActivityCosting(value);
  return result.status === "invalid" ? result.issues : [];
};
const sameExact = (a: { numerator: bigint; denominator: bigint }, b: typeof a) =>
  a.numerator * b.denominator === b.numerator * a.denominator;
const withActivity = (index: number, usage: readonly string[]) => ({
  ...inputs,
  activities: inputs.activities.map((activity, at) =>
    at === index ? { ...activity, usage } : activity,
  ),
});
const withHours = (hours: readonly string[]) => ({
  ...inputs,
  products: inputs.products.map((product, at) => ({ ...product, laborHours: hours[at]! })),
});
const notApplicable = { status: "notApplicable", reason: "zeroLaborHours" };

describe("calculateActivityCosting", () => {
  it("reproduces every cell of both MA-7 tables (display layer)", () => {
    expect(figures(inputs)).toEqual(ma7.expected);
  });

  it("allocates exactly the activity costs by both methods (exact layer)", () => {
    const { cost, exact } = activityCostingTotals(inputs);
    expect(cost).toBe(ma7.totalCost);
    expect(sameExact(exact.abc, exact.cost)).toBe(true);
    expect(exact.traditional && sameExact(exact.traditional, exact.cost)).toBe(true);
  });

  it("keeps the layers apart: three shown 33.33 add to 99.99 (display), the total is 100.00 (exact)", () => {
    const { inputs: fixture, shownAllocation, shownRowsSum, totalCost } = ma7RoundingFixture;
    const shown = figures(fixture).products.map(({ abcOverhead }) => abcOverhead);
    expect(shown).toEqual([shownAllocation, shownAllocation, shownAllocation]);
    const shownSum = shown.reduce((sum, value) => sum + BigInt(value.replace(".", "")), 0n);
    expect(`${shownSum / 100n}.${shownSum % 100n}`).toBe(shownRowsSum);
    const { cost, exact } = activityCostingTotals(fixture);
    expect(cost).toBe(totalCost);
    expect(sameExact(exact.abc, exact.cost)).toBe(true);
  });

  it("refuses an activity whose driver quantities add up to 0 and names it", () => {
    expect(issues(withActivity(1, ["0", "0.000000"]))).toEqual([
      { table: "activities", row: 2, field: "usage", code: "zero_driver_total" },
    ]);
  });

  it("refuses driver quantities that do not match the products one for one (D933 ①)", () => {
    expect(issues(withActivity(0, ["10"]))).toEqual([
      { table: "activities", row: 1, field: "usage", code: "usage_mismatch" },
    ]);
    expect(issues(withActivity(2, ["1", "2", "3"]))).toEqual([
      { table: "activities", row: 3, field: "usage", code: "usage_mismatch" },
    ]);
  });

  it("makes the whole traditional method not applicable with no labour hours", () => {
    const result = figures(withHours(["0", "0"]));
    expect(result.traditionalRate).toEqual(notApplicable);
    expect(result.products.map(({ traditional }) => traditional)).toEqual([
      notApplicable,
      notApplicable,
    ]);
    expect(result.products.map(({ abcUnitCost }) => abcUnitCost)).toEqual(["128.00", "360.00"]);
    const { exact } = activityCostingTotals(withHours(["0", "0"]));
    expect(sameExact(exact.abc, exact.cost)).toBe(true);
    expect(exact.traditional).toBeUndefined();
  });

  it("gives a product with no hours 0.00 when others have hours", () => {
    const [a, b] = figures(withHours(["5000", "0"])).products;
    expect(b?.traditional).toMatchObject({ status: "value", overhead: "0.00", unitCost: "150.00" });
    expect(a?.traditional).toMatchObject({ overhead: "100000.00", unitOverhead: "100.00" });
  });

  it("refuses repeated names (trimmed) in either table", () => {
    const products = [inputs.products[0]!, { ...inputs.products[1]!, name: " A（标准款） " }];
    const activities = inputs.activities.map((activity) => ({ ...activity, name: "X" }));
    expect(issues({ products, activities: inputs.activities })).toEqual([
      { table: "products", row: 2, field: "name", code: "duplicate_name" },
    ]);
    expect(issues({ ...inputs, activities }).map(({ row }) => row)).toEqual([2, 3]);
  });

  it("accepts a product that uses none of an activity", () => {
    const [a, b] = figures(withActivity(0, ["0", "30"])).products;
    // A: 0 + 8,000 + 40,000; B: 30,000 + 12,000 + 10,000
    expect(a?.abcOverhead).toBe("48000.00");
    expect(b?.abcOverhead).toBe("52000.00");
  });

  it("calls an equal unit cost even", () => {
    const even: ActivityCostingInputs = {
      products: [{ name: "P", units: "10", unitDirectCost: "1", laborHours: "5" }],
      activities: [{ name: "X", cost: "100", driver: "D", usage: ["3"] }],
    };
    expect(figures(even).products[0]?.traditional).toMatchObject({
      difference: "0.00",
      verdict: "even",
    });
  });

  it("handles 10 × 10 at the limits without overflow or lost precision", () => {
    const names = Array.from({ length: 10 }, (_item, at) => `N${at + 1}`);
    const wide: ActivityCostingInputs = {
      products: names.map((name, at) => ({
        name,
        units: at === 0 ? "0.000001" : "1000000000",
        unitDirectCost: "1000000000000",
        laborHours: at === 0 ? "0.000001" : "1000000000",
      })),
      activities: names.map((name, at) => ({
        name,
        cost: "1000000000000",
        driver: "D",
        usage: names.map((_product, p) => (p === at ? "0.000001" : "1000000000")),
      })),
    };
    const result = figures(wide);
    expect(result.products).toHaveLength(10);
    const { cost, exact } = activityCostingTotals(wide);
    expect(cost).toBe("10000000000000.00");
    expect(sameExact(exact.abc, exact.cost)).toBe(true);
    expect(exact.traditional && sameExact(exact.traditional, exact.cost)).toBe(true);
  });

  it("refuses 0 or 11 rows in either table", () => {
    const eleven = Array.from({ length: 11 }, (_item, at) => ({
      ...inputs.products[0]!,
      name: `P${at}`,
    }));
    expect(issues({ ...inputs, products: [] }).map(({ code }) => code)).toContain(
      "products_out_of_range",
    );
    expect(issues({ ...inputs, products: eleven }).map(({ code }) => code)).toContain(
      "products_out_of_range",
    );
    expect(issues({ ...inputs, activities: [] }).map(({ code }) => code)).toEqual([
      "activities_out_of_range",
    ]);
  });

  it("finds the exact extremes, skipping even rows and keeping the first of a tie (D933 ⑧)", () => {
    const three = (laborHours: readonly string[]) => ({
      products: laborHours.map((hours, at) => ({
        name: `P${at}`,
        units: "1",
        unitDirectCost: "0",
        laborHours: hours,
      })),
      activities: [{ name: "X", cost: "0.01", driver: "D", usage: ["1", "1", "1"] }],
    });
    expect(activityCostingExtremes(three(["1", "0", "2"]))).toEqual({
      undercosted: 1,
      overcosted: 2,
    });
    expect(activityCostingExtremes(three(["0", "0", "3"]))).toEqual({
      undercosted: 0,
      overcosted: 2,
    });
    expect(activityCostingExtremes(three(["1", "1", "1"]))).toEqual({
      undercosted: undefined,
      overcosted: undefined,
    });
    expect(activityCostingExtremes(three(["0", "0", "0"]))).toEqual({
      undercosted: undefined,
      overcosted: undefined,
    });
  });
});

// AUDIT-07 (D1157) MA7-2: activities explain a gap only for a product with one; the three states
// of the existing `verdict` the fixed sentence now covers.
describe("the activityCosting instruction (AUDIT-07 MA7-2)", () => {
  const verdicts = (value: ActivityCostingInputs) =>
    figures(value).products.map(({ traditional }) =>
      traditional.status === "value" ? traditional.verdict : traditional.status,
    );
  const proportional = {
    ...inputs,
    activities: inputs.activities.map((activity) => ({ ...activity, usage: ["40", "10"] })),
  };

  it("the sample has a gap; proportional drivers are all even; no labour hours not applicable", () => {
    expect(verdicts(inputs)).toEqual(["overcosted", "undercosted"]);
    expect(verdicts(proportional)).toEqual(["even", "even"]);
    expect(verdicts(withHours(["0", "0"]))).toEqual(["notApplicable", "notApplicable"]);
  });

  it("explains the activities only for a product with a gap", () => {
    const instruction = interpretInstruction(true, "activityCosting");
    expect(instruction).toContain(
      "Only for a product whose `verdict` is undercosted or overcosted, explain which activities drive the gap; for an even product say both methods agree. When no product is undercosted or overcosted, say there is no gap to explain.",
    );
    expect(instruction).not.toContain("Explain which activities drive the gap.");
  });
});

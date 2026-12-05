import { describe, expect, it } from "vitest";
import {
  activityCostingFieldIssue as issue,
  activityCostingInputSchema,
} from "@erp/core/contracts/activity-costing";
import { ma7ActivityCosting as ma7 } from "@erp/core/textbook";

// FAMA-15 (D923 ⑥): each field at its limit (N) and one step past it (N+1), compared as text.
describe("activityCostingFieldIssue", () => {
  it.each([
    ["units", "1000000000", undefined],
    ["units", "1000000000.000001", "too_large"],
    ["units", "0.000001", undefined],
    ["units", "0", "not_positive"],
    ["units", "0.000000", "not_positive"],
    ["units", "1.0000001", "invalid_decimal"],
    ["laborHours", "0", undefined],
    ["laborHours", "1000000000", undefined],
    ["laborHours", "1000000001", "too_large"],
    ["usage", "1000000000.000000", undefined],
    ["usage", "-1", "invalid_decimal"],
    ["unitDirectCost", "1000000000000", undefined],
    ["unitDirectCost", "1000000000000.01", "too_large"],
    ["unitDirectCost", "1.001", "invalid_decimal"],
    ["cost", "0", undefined],
    ["cost", "10000000000000", "invalid_decimal"],
    ["cost", "1e3", "invalid_decimal"],
    ["cost", " 1", "invalid_decimal"],
  ] as const)("%s %j → %s", (field, value, code) => {
    expect(issue(field, value)).toBe(code);
  });

  it("takes names and drivers of 1–40 characters once trimmed and 80 UTF-16 units as typed", () => {
    expect(issue("name", "作".repeat(40))).toBeUndefined();
    expect(issue("name", ` ${"作".repeat(40)} `)).toBeUndefined();
    expect(issue("name", "作".repeat(41))).toBe("invalid_name");
    expect(issue("name", "𝔸".repeat(40))).toBeUndefined();
    expect(issue("name", ` ${"作".repeat(39)}`.padEnd(80))).toBeUndefined();
    expect(issue("name", ` ${"作".repeat(39)}`.padEnd(81))).toBe("invalid_name");
    expect(issue("driver", "   ")).toBe("invalid_name");
    expect(issue("driver", 1)).toBe("invalid_name");
  });
});

describe("activityCostingInputSchema", () => {
  const rows = <T>(row: T, count: number) => Array.from({ length: count }, () => row);
  const product = ma7.inputs.products[0]!;
  const activity = { ...ma7.inputs.activities[0]!, usage: ["1"] };

  it("accepts MA-7, an empty table and up to 20 rows; whole-table rules are the calculation's", () => {
    expect(activityCostingInputSchema.safeParse(ma7.inputs).success).toBe(true);
    const twenty = { products: rows(product, 20), activities: rows(activity, 20) };
    expect(activityCostingInputSchema.safeParse(twenty).success).toBe(true);
    for (const table of ["products", "activities"])
      expect(activityCostingInputSchema.safeParse({ ...ma7.inputs, [table]: [] }).success).toBe(
        true,
      );
  });

  it("refuses 21 rows, an extra field and a bad cell with its path", () => {
    const refused = (value: unknown) => activityCostingInputSchema.safeParse(value).success;
    expect(refused({ ...ma7.inputs, products: rows(product, 21) })).toBe(false);
    expect(refused({ ...ma7.inputs, result: {} })).toBe(false);
    expect(refused({ ...ma7.inputs, products: [{ ...product, extra: "1" }] })).toBe(false);
    const bad = { ...ma7.inputs, activities: [{ ...activity, usage: ["1", "x"] }] };
    const parsed = activityCostingInputSchema.safeParse(bad);
    expect(parsed.error?.issues.map(({ path, message }) => ({ path, message }))).toEqual([
      { path: ["activities", 0, "usage", 1], message: "invalid_decimal" },
    ]);
  });
});

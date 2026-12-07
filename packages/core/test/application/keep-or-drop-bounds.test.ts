// FAMA-23 (D980, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateKeepOrDrop,
  keepOrDropFieldIssue,
  keepOrDropInputSchema,
} from "@erp/core/contracts/keep-or-drop";
import { ma11KeepOrDrop as ma11 } from "@erp/core/textbook";

const keepOrDropBounds = [
  ["revenue", "1000000000000.00", "1000000000000.01", "too_large"],
  ["revenue", "0", "-0.01", "invalid_decimal"],
  ["variableCost", "273437.25", "273437.255", "invalid_decimal"],
  ["avoidableFixedCost", "1000000000000", "1000000000000.01", "too_large"],
  ["allocatedFixedCost", "0.00", "-0.01", "invalid_decimal"],
  ["alternativeIncome", "1000000000000.00", "1000000000000.01", "too_large"],
  ["otherProductsProfit", "1000000000000.00", "1000000000000.01", "too_large"],
  ["otherProductsProfit", "-1000000000000.00", "-1000000000000.01", "too_small"],
  ["otherProductsProfit", "-0.01", "-0.001", "invalid_decimal"],
] as const;

describe("MA-11 field bounds (unit layer)", () => {
  it.each(keepOrDropBounds)("%s accepts %s and refuses %s", (field, last, first, code) => {
    expect(keepOrDropFieldIssue(field, last)).toBeUndefined();
    expect(keepOrDropFieldIssue(field, first)).toBe(code);
    expect(keepOrDropInputSchema.safeParse({ ...ma11.inputs, [field]: last }).success).toBe(true);
    expect(calculateKeepOrDrop({ ...ma11.inputs, [field]: first })).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
    expect(keepOrDropInputSchema.safeParse({ ...ma11.inputs, [field]: first }).success).toBe(false);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "--1"])("refuses %j as an amount", (text) => {
    expect(keepOrDropFieldIssue("revenue", text)).toBe("invalid_decimal");
    expect(keepOrDropFieldIssue("otherProductsProfit", text)).toBe("invalid_decimal");
  });

  it("names every broken field in the order of the form", () => {
    const inputs = { ...ma11.inputs, otherProductsProfit: "x", revenue: "-1" };
    expect(calculateKeepOrDrop(inputs)).toEqual({
      status: "invalid",
      issues: [
        { field: "revenue", code: "invalid_decimal" },
        { field: "otherProductsProfit", code: "invalid_decimal" },
      ],
    });
  });

  it("refuses a sent result, any other extra field, a missing field or a text over 40", () => {
    for (const extra of [{ result: ma11.expected }, { note: "x" }])
      expect(keepOrDropInputSchema.safeParse({ ...ma11.inputs, ...extra }).success).toBe(false);
    const { revenue: _, ...missing } = ma11.inputs;
    expect(keepOrDropInputSchema.safeParse(missing).success).toBe(false);
    const long = { ...ma11.inputs, revenue: "1".repeat(41) };
    expect(keepOrDropInputSchema.safeParse(long).success).toBe(false);
  });
});

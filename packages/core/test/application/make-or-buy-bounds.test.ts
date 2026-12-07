// FAMA-21 (D959, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateMakeOrBuy,
  makeOrBuyFieldIssue,
  makeOrBuyInputSchema,
} from "@erp/core/contracts/make-or-buy";
import { ma10MakeOrBuy as ma10 } from "@erp/core/textbook";

const makeOrBuyBounds = [
  ["requiredUnits", "1000000000", "1000000001", "too_large"],
  ["requiredUnits", "1", "0", "zero_units"],
  ["requiredUnits", "11000", "11000.5", "invalid_integer"],
  ["directMaterials", "1000000000000.00", "1000000000000.01", "too_large"],
  ["directLabor", "22.25", "22.255", "invalid_decimal"],
  ["variableOverhead", "0", "-0.01", "invalid_decimal"],
  ["avoidableFixedCost", "1000000000000", "1000000000000.01", "too_large"],
  ["allocatedFixedCost", "0.00", "-0.01", "invalid_decimal"],
  ["purchasePrice", "78.05", "78.055", "invalid_decimal"],
  ["idleCapacityIncome", "1000000000000.00", "1000000000000.01", "too_large"],
] as const;

describe("MA-10 field bounds (unit layer)", () => {
  it.each(makeOrBuyBounds)("%s accepts %s and refuses %s", (field, last, first, code) => {
    expect(makeOrBuyFieldIssue(field, last)).toBeUndefined();
    expect(makeOrBuyFieldIssue(field, first)).toBe(code);
    expect(makeOrBuyInputSchema.safeParse({ ...ma10.inputs, [field]: last }).success).toBe(true);
    expect(calculateMakeOrBuy({ ...ma10.inputs, [field]: first })).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
    expect(makeOrBuyInputSchema.safeParse({ ...ma10.inputs, [field]: first }).success).toBe(false);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000"])("refuses %j as an amount or units", (text) => {
    expect(makeOrBuyFieldIssue("purchasePrice", text)).toBe("invalid_decimal");
    expect(makeOrBuyFieldIssue("requiredUnits", text)).toBe("invalid_integer");
  });

  it("names every broken field in the order of the form", () => {
    const inputs = { ...ma10.inputs, idleCapacityIncome: "x", requiredUnits: "0" };
    expect(calculateMakeOrBuy(inputs)).toEqual({
      status: "invalid",
      issues: [
        { field: "requiredUnits", code: "zero_units" },
        { field: "idleCapacityIncome", code: "invalid_decimal" },
      ],
    });
  });

  it("refuses a sent result, any other extra field, a missing field or a text over 40", () => {
    for (const extra of [{ result: ma10.expected }, { note: "x" }])
      expect(makeOrBuyInputSchema.safeParse({ ...ma10.inputs, ...extra }).success).toBe(false);
    const { purchasePrice: _, ...missing } = ma10.inputs;
    expect(makeOrBuyInputSchema.safeParse(missing).success).toBe(false);
    const long = { ...ma10.inputs, purchasePrice: "1".repeat(41) };
    expect(makeOrBuyInputSchema.safeParse(long).success).toBe(false);
  });
});

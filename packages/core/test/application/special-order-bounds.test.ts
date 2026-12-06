// FAMA-19 (D945, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateSpecialOrder,
  specialOrderFieldIssue,
  specialOrderInputSchema,
} from "@erp/core/contracts/special-order";
import { ma9SpecialOrder as ma9 } from "@erp/core/textbook";

const specialOrderBounds = [
  ["capacityUnits", "1000000000", "1000000001", "too_large"],
  ["capacityUnits", "10000", "10000.5", "invalid_integer"],
  ["regularUnits", "0", "-1", "invalid_integer"],
  ["orderUnits", "1", "0.5", "invalid_integer"],
  ["regularPrice", "1000000000000.00", "1000000000000.01", "too_large"],
  ["unitVariableCost", "180.25", "180.255", "invalid_decimal"],
  ["fixedCost", "0", "-0.01", "invalid_decimal"],
  ["orderPrice", "1000000000000", "1000000000000.01", "too_large"],
  ["specificFixedCost", "0.00", "-0.01", "invalid_decimal"],
] as const;

describe("MA-9 field bounds (unit layer)", () => {
  it.each(specialOrderBounds)("%s accepts %s and refuses %s", (field, last, first, code) => {
    expect(specialOrderFieldIssue(field, last)).toBeUndefined();
    expect(specialOrderFieldIssue(field, first)).toBe(code);
    expect(specialOrderInputSchema.safeParse({ ...ma9.inputs, [field]: last }).success).toBe(true);
    expect(calculateSpecialOrder({ ...ma9.inputs, [field]: first })).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
    expect(specialOrderInputSchema.safeParse({ ...ma9.inputs, [field]: first }).success).toBe(
      false,
    );
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000"])("refuses %j as an amount", (text) => {
    expect(specialOrderFieldIssue("orderPrice", text)).toBe("invalid_decimal");
    expect(specialOrderFieldIssue("orderUnits", text)).toBe("invalid_integer");
  });

  it("lets the three whole-set rules through the schema; only the calculation refuses them", () => {
    const cases = [
      [{ regularUnits: "10001" }, "regularUnits", "regular_exceeds_capacity"],
      [{ orderUnits: "0" }, "orderUnits", "zero_order_units"],
      [{ orderUnits: "10001" }, "orderUnits", "order_exceeds_capacity"],
    ] as const;
    for (const [change, field, code] of cases) {
      const inputs = { ...ma9.inputs, ...change };
      expect(specialOrderInputSchema.safeParse(inputs).success).toBe(true);
      expect(calculateSpecialOrder(inputs)).toEqual({
        status: "invalid",
        issues: [{ field, code }],
      });
    }
  });

  it("refuses a sent result, any other extra field, a missing field or a text over 40", () => {
    for (const extra of [{ result: ma9.expected }, { note: "x" }])
      expect(specialOrderInputSchema.safeParse({ ...ma9.inputs, ...extra }).success).toBe(false);
    const { fixedCost: _, ...missing } = ma9.inputs;
    expect(specialOrderInputSchema.safeParse(missing).success).toBe(false);
    const long = { ...ma9.inputs, fixedCost: "1".repeat(41) };
    expect(specialOrderInputSchema.safeParse(long).success).toBe(false);
  });
});

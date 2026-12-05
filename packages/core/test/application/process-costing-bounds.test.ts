// FAMA-17 (D940 ②) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateProcessCosting,
  processCostingFieldIssue,
  processCostingInputSchema,
} from "@erp/core/contracts/process-costing";
import { ma8ProcessCosting as ma8 } from "@erp/core/textbook";

const bounds = [
  ["openingCompletion", "100", "100.01", "too_large"],
  ["endingCompletion", "0", "-0.01", "invalid_decimal"],
  ["endingCompletion", "12.25", "12.255", "invalid_decimal"],
  ["unitsStarted", "1000000000", "1000000000.000001", "too_large"],
  ["unitsStarted", "1000.000001", "1000.0000001", "invalid_decimal"],
  ["currentMaterials", "1000000000000", "1000000000000.01", "too_large"],
  ["currentConversion", "23000.25", "23000.255", "invalid_decimal"],
] as const;

describe("MA-8 field bounds (unit layer)", () => {
  it.each(bounds)("%s accepts %s and refuses %s", (field, last, first, code) => {
    expect(processCostingFieldIssue(field, last)).toBeUndefined();
    expect(processCostingFieldIssue(field, first)).toBe(code);
    const refused = calculateProcessCosting({ ...ma8.inputs, [field]: first });
    expect(refused).toEqual({ status: "invalid", issues: [{ field, code }] });
    expect(processCostingInputSchema.safeParse({ ...ma8.inputs, [field]: first }).success).toBe(
      false,
    );
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000"])("refuses %j as a decimal", (text) => {
    expect(processCostingFieldIssue("openingUnits", text)).toBe("invalid_decimal");
  });

  it("refuses a sent result and any other extra field", () => {
    for (const extra of [{ result: ma8.expected }, { note: "x" }])
      expect(processCostingInputSchema.safeParse({ ...ma8.inputs, ...extra }).success).toBe(false);
  });

  it("leaves the whole-set rules to the calculation", () => {
    const over = { ...ma8.inputs, unitsCompleted: "1201" };
    expect(processCostingInputSchema.safeParse(over).success).toBe(true);
    expect(calculateProcessCosting(over)).toMatchObject({ status: "invalid" });
  });
});

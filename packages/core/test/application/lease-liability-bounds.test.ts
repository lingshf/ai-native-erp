// FAMA-32 (D1047, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateLeaseLiability,
  type LeaseLiabilityField,
  leaseLiabilityFieldIssue,
} from "@erp/core/contracts/lease-liability";
import { leaseLiabilityInputSchema } from "@erp/core/contracts/lease-liability-schema";
import { fa14LeaseLiability as fa14 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const leaseLiabilityBounds: readonly (readonly [LeaseLiabilityField, string, string, string])[] = [
  ["payment", "0.01", "0.00", "too_small"],
  ["payment", MAX, OVER, "too_large"],
  ["payment", "100.25", "100.255", "invalid_decimal"],
  ["periods", "1", "0", "too_small"],
  ["periods", "60", "61", "too_large"],
  ["periods", "5", "1.5", "invalid_integer"],
  ["ratePercent", "0.00", "-0.01", "too_small"],
  ["ratePercent", "20.00", "20.01", "too_large"],
  ["timing", "start", "", "invalid_timing"],
  ["timing", "end", "middle", "invalid_timing"],
  ["initialDirectCosts", "0", "-0.01", "too_small"],
  ["initialDirectCosts", MAX, OVER, "too_large"],
];

describe("FA-14 field bounds (unit layer)", () => {
  it.each(leaseLiabilityBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(leaseLiabilityFieldIssue(field, last)).toBeUndefined();
    expect(leaseLiabilityFieldIssue(field, next)).toBe(code);
    expect(calculateLeaseLiability({ ...fa14.inputs, [field]: last }).status).toBe("ok");
    expect(calculateLeaseLiability({ ...fa14.inputs, [field]: next })).toEqual({
      status: "invalid",
      issues: [{ path: [field], code }],
    });
    const parsed = leaseLiabilityInputSchema.safeParse({ ...fa14.inputs, [field]: next });
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-", "1."])("refuses %j as a decimal", (text) => {
    expect(leaseLiabilityFieldIssue("payment", text)).toBe("invalid_decimal");
    expect(leaseLiabilityFieldIssue("periods", text)).toBe("invalid_integer");
  });

  it("refuses a missing timing, a sent result, a missing field and any other extra field", () => {
    const { timing: _, ...noTiming } = fa14.inputs;
    const { periods: __, ...noPeriods } = fa14.inputs;
    expect(leaseLiabilityFieldIssue("timing", undefined)).toBe("invalid_timing");
    for (const inputs of [
      noTiming,
      noPeriods,
      { ...fa14.inputs, result: fa14.expected },
      { ...fa14.inputs, note: "x" },
    ])
      expect(leaseLiabilityInputSchema.safeParse(inputs).success).toBe(false);
    expect(leaseLiabilityInputSchema.safeParse(fa14.inputs).success).toBe(true);
  });
});

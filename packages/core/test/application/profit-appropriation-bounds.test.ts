// FAMA-25 (D994, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateProfitAppropriation,
  profitAppropriationFieldIssue,
  profitAppropriationInputSchema,
} from "@erp/core/contracts/profit-appropriation";
import { fa10ProfitAppropriation as fa10, fa10Contrasts } from "@erp/core/textbook";

const profitAppropriationBounds = [
  ["openingRetained", "1000000000000.00", "1000000000000.01", "too_large"],
  ["netProfit", "-1000000000000.00", "-1000000000000.01", "too_small"],
  ["netProfit", "150000.25", "150000.255", "invalid_decimal"],
  ["statutoryRate", "100", "100.01", "too_large"],
  ["statutoryCapRatio", "0", "-0.01", "invalid_decimal"],
  ["discretionaryRate", "12.25", "12.255", "invalid_decimal"],
  ["statutoryReserveBalance", "0", "-0.01", "invalid_decimal"],
  ["registeredCapital", "0.01", "0", "too_small"],
  ["registeredCapital", "1000000000000.00", "1000000000000.01", "too_large"],
  ["dividends", "0", "-0.01", "invalid_decimal"],
] as const;

/** The loss-forward contrast pays no dividend, so no accepted value trips the dividend rule. */
const base = fa10Contrasts.lossForward.inputs;

describe("FA-10 field bounds (unit layer)", () => {
  it.each(profitAppropriationBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(profitAppropriationFieldIssue(field, last)).toBeUndefined();
    expect(profitAppropriationFieldIssue(field, next)).toBe(code);
    expect(calculateProfitAppropriation({ ...base, [field]: last })).toMatchObject({
      status: "value",
    });
    expect(calculateProfitAppropriation({ ...base, [field]: next })).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
    expect(profitAppropriationInputSchema.safeParse({ ...base, [field]: next }).success).toBe(
      false,
    );
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-"])("refuses %j as a decimal", (text) => {
    expect(profitAppropriationFieldIssue("netProfit", text)).toBe("invalid_decimal");
  });

  it("refuses a sent result and any other extra field", () => {
    for (const extra of [{ result: fa10.expected }, { note: "x" }])
      expect(profitAppropriationInputSchema.safeParse({ ...fa10.inputs, ...extra }).success).toBe(
        false,
      );
  });

  it("leaves the dividend rule to the calculation", () => {
    const over = fa10Contrasts.lossForwardDividends.inputs;
    expect(profitAppropriationInputSchema.safeParse(over).success).toBe(true);
    expect(calculateProfitAppropriation(over)).toMatchObject({ status: "invalid" });
  });
});

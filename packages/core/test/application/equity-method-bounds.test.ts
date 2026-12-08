// FAMA-30 (D1042, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateEquityMethod,
  type EquityMethodField,
  equityMethodFieldIssue,
  equityMethodFieldIssues,
} from "@erp/core/contracts/equity-method";
import { equityMethodInputSchema } from "@erp/core/contracts/equity-method-schema";
import { fa12EquityMethod as fa12 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const equityMethodBounds: readonly (readonly [EquityMethodField, string, string, string])[] = [
  ["cost", "0.01", "0.00", "too_small"],
  ["cost", MAX, OVER, "too_large"],
  ["investeeFairNetAssets", "0", "-0.01", "too_small"],
  ["investeeFairNetAssets", MAX, OVER, "too_large"],
  ["ownershipPercent", "20.00", "19.99", "too_small"],
  ["ownershipPercent", "50.00", "50.01", "too_large"],
  ["investeeNetIncome", `-${MAX}`, `-${OVER}`, "too_small"],
  ["investeeNetIncome", MAX, OVER, "too_large"],
  ["investeeOci", `-${MAX}`, `-${OVER}`, "too_small"],
  ["investeeOci", MAX, OVER, "too_large"],
  ["investeeDividends", "0", "-0.01", "too_small"],
  ["investeeDividends", MAX, OVER, "too_large"],
  ["cost", "100.25", "100.255", "invalid_decimal"],
];

describe("FA-12 field bounds (unit layer)", () => {
  it.each(equityMethodBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(equityMethodFieldIssue(field, last)).toBeUndefined();
    expect(equityMethodFieldIssue(field, next)).toBe(code);
    // N may still meet the whole-set rule (dividends at their limit); no field is refused.
    expect(equityMethodFieldIssues({ ...fa12.inputs, [field]: last })).toEqual([]);
    expect(calculateEquityMethod({ ...fa12.inputs, [field]: next })).toEqual({
      status: "invalid",
      issues: [{ path: [field], code }],
    });
    const parsed = equityMethodInputSchema.safeParse({ ...fa12.inputs, [field]: next });
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-", "1."])("refuses %j as a decimal", (text) => {
    expect(equityMethodFieldIssue("investeeNetIncome", text)).toBe("invalid_decimal");
  });

  it("refuses a sent result, a missing field and any other extra field", () => {
    const { investeeDividends: _, ...missing } = fa12.inputs;
    for (const inputs of [
      { ...fa12.inputs, result: fa12.expected },
      { ...fa12.inputs, note: "x" },
      missing,
    ])
      expect(equityMethodInputSchema.safeParse(inputs).success).toBe(false);
    expect(equityMethodInputSchema.safeParse(fa12.inputs).success).toBe(true);
  });
});

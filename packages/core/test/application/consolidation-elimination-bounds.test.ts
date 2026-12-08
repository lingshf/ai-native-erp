// FAMA-31 (D1046, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  type ConsolidationEliminationField,
  calculateConsolidationElimination,
  consolidationEliminationFieldIssue,
  consolidationEliminationFieldIssues,
  consolidationEliminationLimits,
} from "@erp/core/contracts/consolidation-elimination";
import { consolidationEliminationInputSchema } from "@erp/core/contracts/consolidation-elimination-schema";
import { fa13ConsolidationElimination as fa13 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const bounds: readonly (readonly [ConsolidationEliminationField, string, string, string])[] = [
  ["cost", "0.01", "0.00", "too_small"],
  ["cost", MAX, OVER, "too_large"],
  ["ownershipPercent", "50.01", "50.00", "too_small"],
  ["ownershipPercent", "100.00", "100.01", "too_large"],
  ["subsidiaryOpeningEquity", "0", "-0.01", "too_small"],
  ["subsidiaryOpeningEquity", MAX, OVER, "too_large"],
  ["subsidiaryNetIncome", `-${MAX}`, `-${OVER}`, "too_small"],
  ["subsidiaryNetIncome", MAX, OVER, "too_large"],
  ["subsidiaryDividends", "0", "-0.01", "too_small"],
  ["subsidiaryDividends", MAX, OVER, "too_large"],
  ["parentOwnIncome", `-${MAX}`, `-${OVER}`, "too_small"],
  ["parentOwnIncome", MAX, OVER, "too_large"],
  ["intraSales", "0", "-0.01", "too_small"],
  ["intraSales", MAX, OVER, "too_large"],
  ["intraCost", "0", "-0.01", "too_small"],
  ["intraCost", MAX, OVER, "too_large"],
  ["unsoldPercent", "0.00", "-0.01", "too_small"],
  ["unsoldPercent", "100.00", "100.01", "too_large"],
  ["cost", "100.25", "100.255", "invalid_decimal"],
];

describe("FA-13 field bounds (unit layer)", () => {
  it.each(bounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(consolidationEliminationFieldIssue(field, last)).toBeUndefined();
    expect(consolidationEliminationFieldIssue(field, next)).toBe(code);
    // N may still break a whole-set rule (a cost of 0.01); no field is refused.
    expect(consolidationEliminationFieldIssues({ ...fa13.inputs, [field]: last })).toEqual([]);
    expect(calculateConsolidationElimination({ ...fa13.inputs, [field]: next })).toEqual({
      status: "invalid",
      issues: [{ path: [field], code }],
    });
    const parsed = consolidationEliminationInputSchema.safeParse({ ...fa13.inputs, [field]: next });
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-", "1."])("refuses %j as a decimal", (text) => {
    expect(consolidationEliminationFieldIssue("subsidiaryNetIncome", text)).toBe("invalid_decimal");
  });

  it("gives the page each field's limits as text", () => {
    expect(consolidationEliminationLimits("ownershipPercent")).toEqual({
      min: "50.01",
      max: "100.00",
    });
    expect(consolidationEliminationLimits("parentOwnIncome")).toEqual({ min: `-${MAX}`, max: MAX });
  });

  it("refuses a sent result, a missing field and any other extra field", () => {
    const { unsoldPercent: _, ...missing } = fa13.inputs;
    for (const inputs of [
      { ...fa13.inputs, result: fa13.expected },
      { ...fa13.inputs, note: "x" },
      missing,
    ])
      expect(consolidationEliminationInputSchema.safeParse(inputs).success).toBe(false);
    expect(consolidationEliminationInputSchema.safeParse(fa13.inputs).success).toBe(true);
  });
});

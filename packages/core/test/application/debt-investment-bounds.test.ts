// FAMA-33 (D1055, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateDebtInvestment,
  type DebtInvestmentField,
  debtInvestmentFieldIssue,
} from "@erp/core/contracts/debt-investment";
import { debtInvestmentInputSchema } from "@erp/core/contracts/debt-investment-schema";
import { fa15DebtInvestment as fa15, fa15Widest } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
/** Face value and price move together, so the whole set stays valid on the accepted side. */
const debtInvestmentBounds: readonly (readonly [DebtInvestmentField, string, string, string])[] = [
  ["faceValue", "0.01", "0.00", "too_small"],
  ["faceValue", MAX, OVER, "too_large"],
  ["faceValue", "100.25", "100.255", "invalid_decimal"],
  ["couponRatePercent", "0.00", "-0.01", "too_small"],
  ["couponRatePercent", "20.00", "20.01", "too_large"],
  ["periods", "1", "0", "too_small"],
  ["periods", "60", "61", "too_large"],
  ["periods", "5", "1.5", "invalid_integer"],
  ["price", "0.01", "0.00", "too_small"],
  ["price", MAX, OVER, "too_large"],
  ["transactionCosts", "0", "-0.01", "too_small"],
  ["transactionCosts", MAX, OVER, "too_large"],
];
/** An input set that stays `ok` with the field at its last accepted value (the widest set for costs). */
const validWith = (field: DebtInvestmentField, value: string) =>
  field === "faceValue" || field === "price"
    ? { ...fa15.inputs, faceValue: value, price: value, transactionCosts: "0" }
    : field === "transactionCosts"
      ? { ...fa15Widest.inputs, transactionCosts: value }
      : { ...fa15.inputs, [field]: value };

describe("FA-15 field bounds (unit layer)", () => {
  it.each(debtInvestmentBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(debtInvestmentFieldIssue(field, last)).toBeUndefined();
    expect(debtInvestmentFieldIssue(field, next)).toBe(code);
    expect(calculateDebtInvestment(validWith(field, last)).status).toBe("ok");
    expect(calculateDebtInvestment({ ...fa15.inputs, [field]: next })).toEqual({
      status: "fieldIssues",
      issues: [{ path: [field], code }],
    });
    const parsed = debtInvestmentInputSchema.safeParse({ ...fa15.inputs, [field]: next });
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-", "1."])("refuses %j as a decimal", (text) => {
    expect(debtInvestmentFieldIssue("faceValue", text)).toBe("invalid_decimal");
    expect(debtInvestmentFieldIssue("periods", text)).toBe("invalid_integer");
  });

  it("refuses a sent result, a missing field and any other extra field", () => {
    const { periods: _, ...noPeriods } = fa15.inputs;
    for (const inputs of [
      noPeriods,
      { ...fa15.inputs, result: fa15.expected },
      { ...fa15.inputs, note: "x" },
    ])
      expect(debtInvestmentInputSchema.safeParse(inputs).success).toBe(false);
    expect(debtInvestmentFieldIssue("periods", undefined)).toBe("invalid_integer");
    expect(debtInvestmentInputSchema.safeParse(fa15.inputs).success).toBe(true);
  });
});

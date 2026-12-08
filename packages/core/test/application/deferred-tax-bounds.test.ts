// FAMA-28 (D1025, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1), the 1–5 rows and the whole-set rule. The component and HTTP
// layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateDeferredTax,
  type DeferredTaxField,
  deferredTaxFieldIssue,
  type DeferredTaxInputs,
} from "@erp/core/contracts/deferred-tax";
import { deferredTaxInputSchema } from "@erp/core/contracts/deferred-tax-schema";
import { fa11DeferredTax as fa11 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const wholeBounds = [
  ["taxRate", "0.01", "0", "too_small"],
  ["taxRate", "50.00", "50.01", "too_large"],
  ["accountingProfit", `-${MAX}`, `-${OVER}`, "too_small"],
  ["accountingProfit", MAX, OVER, "too_large"],
  ["accountingProfit", "100.25", "100.255", "invalid_decimal"],
  ["nonDeductibleExpenses", "0", "-0.01", "too_small"],
  ["nonDeductibleExpenses", MAX, OVER, "too_large"],
  ["exemptIncome", "0", "-0.01", "too_small"],
  ["exemptIncome", MAX, OVER, "too_large"],
] as const;
const rowBounds = (
  ["openingCarrying", "openingTaxBase", "closingCarrying", "closingTaxBase"] as const
)
  .flatMap((field) => [
    [field, "0", "-0.01", "too_small"],
    [field, MAX, OVER, "too_large"],
    [field, "0.25", "0.255", "invalid_decimal"],
  ])
  .concat([["item", "inventory", "goodwill", "unknown_item"]]) as readonly (readonly [
  DeferredTaxField,
  string,
  string,
  string,
])[];

const withRow = (field: DeferredTaxField, value: string): DeferredTaxInputs => ({
  ...fa11.inputs,
  items: fa11.inputs.items.map((row, index) => (index === 0 ? { ...row, [field]: value } : row)),
});
const rows = (count: number) =>
  ["receivable", "inventory", "fixedAsset", "tradingFinancialAsset", "provision", "receivable"]
    .slice(0, count)
    .map((item) => ({ ...fa11.inputs.items[0], item }) as DeferredTaxInputs["items"][number]);

describe("FA-11 field bounds (unit layer)", () => {
  it.each(wholeBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(deferredTaxFieldIssue(field, last)).toBeUndefined();
    expect(deferredTaxFieldIssue(field, next)).toBe(code);
    expect(calculateDeferredTax({ ...fa11.inputs, [field]: last }).status).not.toBe("invalid");
    expect(calculateDeferredTax({ ...fa11.inputs, [field]: next })).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
    const parsed = deferredTaxInputSchema.safeParse({ ...fa11.inputs, [field]: next });
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([[field]]);
  });

  it.each(rowBounds)("row %s accepts %s and refuses %s", (field, last, next, code) => {
    expect(deferredTaxFieldIssue(field, last)).toBeUndefined();
    expect(deferredTaxFieldIssue(field, next)).toBe(code);
    expect(calculateDeferredTax(withRow(field, last)).status).not.toBe("invalid");
    expect(calculateDeferredTax(withRow(field, next))).toEqual({
      status: "invalid",
      issues: [{ row: 1, field, code }],
    });
    const parsed = deferredTaxInputSchema.safeParse(withRow(field, next));
    expect(parsed.error?.issues.map((issue) => issue.path)).toEqual([["items", 0, field]]);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000", "-", "1."])("refuses %j as a decimal", (text) => {
    expect(deferredTaxFieldIssue("accountingProfit", text)).toBe("invalid_decimal");
  });

  it("accepts 1 and 5 rows; refuses 0 and 6, before any repeated item", () => {
    for (const count of [1, 5]) {
      const inputs = { ...fa11.inputs, items: rows(count) };
      expect(deferredTaxInputSchema.safeParse(inputs).success).toBe(true);
      expect(calculateDeferredTax(inputs).status).not.toBe("invalid");
    }
    for (const count of [0, 6]) {
      const inputs = { ...fa11.inputs, items: rows(count) };
      expect(deferredTaxInputSchema.safeParse(inputs).success).toBe(false);
      expect(calculateDeferredTax(inputs)).toEqual({
        status: "invalid",
        issues: [{ code: "items_out_of_range" }],
      });
    }
  });

  it("refuses a sent result and any other extra field", () => {
    for (const extra of [{ result: fa11.expected }, { note: "x" }])
      expect(deferredTaxInputSchema.safeParse({ ...fa11.inputs, ...extra }).success).toBe(false);
  });

  it("leaves a repeated item to the calculation, on the repeat's row", () => {
    const repeated = { ...fa11.inputs, items: [...fa11.inputs.items, fa11.inputs.items[1]] };
    expect(deferredTaxInputSchema.safeParse(repeated).success).toBe(true);
    expect(calculateDeferredTax(repeated)).toEqual({
      status: "invalid",
      issues: [{ row: 5, field: "item", code: "duplicate_item" }],
    });
  });
});

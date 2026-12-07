// FAMA-22 (D979, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateInventoryWriteDown,
  inventoryWriteDownFieldIssue,
  inventoryWriteDownInputSchema,
} from "@erp/core/contracts/inventory-write-down";
import { fa9InventoryWriteDown as fa9 } from "@erp/core/textbook";

const inventoryWriteDownBounds = [
  ["sellingPrice", "1000000000000.00", "1000000000000.01", "too_large"],
  ["sellingPrice", "0", "-0.01", "invalid_decimal"],
  ["costToComplete", "12.25", "12.255", "invalid_decimal"],
  ["sellingCosts", "1000000000000", "1000000000000.01", "too_large"],
  ["cost", "1000000000000.00", "1000000000000.01", "too_large"],
  ["existingAllowance", "0", "-0.01", "invalid_decimal"],
  // 39 code points but 41 UTF-16 units: only a count of units refuses it.
  ["label", `${"天".repeat(38)}😀`, `${"天".repeat(39)}😀`, "invalid_label"],
  ["label", "天", "", "invalid_label"],
] as const;

const first = fa9.inputs.items[0];
const withField = (field: (typeof inventoryWriteDownBounds)[number][0], value: string) => ({
  items: [{ ...first, [field]: value }],
});

describe("FA-9 field bounds (unit layer)", () => {
  it.each(inventoryWriteDownBounds)("%s accepts %s and refuses %s", (field, last, next, code) => {
    expect(inventoryWriteDownFieldIssue(field, last)).toBeUndefined();
    expect(inventoryWriteDownFieldIssue(field, next)).toBe(code);
    expect(calculateInventoryWriteDown(withField(field, last))).toMatchObject({ status: "value" });
    expect(calculateInventoryWriteDown(withField(field, next))).toEqual({
      status: "invalid",
      issues: [{ row: 1, field, code }],
    });
    expect(inventoryWriteDownInputSchema.safeParse(withField(field, next)).success).toBe(false);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000"])("refuses %j as a decimal", (text) => {
    expect(inventoryWriteDownFieldIssue("cost", text)).toBe("invalid_decimal");
  });

  it("refuses a sent result and any other extra field", () => {
    for (const extra of [{ result: fa9.expected }, { note: "x" }])
      expect(inventoryWriteDownInputSchema.safeParse({ ...fa9.inputs, ...extra }).success).toBe(
        false,
      );
    const extraInItem = { items: [{ ...first, note: "x" }] };
    expect(inventoryWriteDownInputSchema.safeParse(extraInItem).success).toBe(false);
  });

  it("leaves the row rule and the 1..8 item count to the calculation, up to 16 sent", () => {
    const sent = (count: number) => ({ items: Array.from({ length: count }, () => first) });
    for (const count of [0, 9, 16])
      expect(inventoryWriteDownInputSchema.safeParse(sent(count)).success).toBe(true);
    expect(inventoryWriteDownInputSchema.safeParse(sent(17)).success).toBe(false);
    const above = { items: [{ ...first, existingAllowance: "48000.01" }] };
    expect(inventoryWriteDownInputSchema.safeParse(above).success).toBe(true);
  });
});

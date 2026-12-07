// FAMA-20 (D958) unit layer of the three-layer bounds: each field's last accepted value (N) and
// first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateInventoryCosting,
  inventoryCostingFieldIssue,
  inventoryCostingInputSchema,
} from "@erp/core/contracts/inventory-costing";
import { fa8InventoryCosting as fa8 } from "@erp/core/textbook";

const inventoryBounds = [
  ["openingQuantity", "1000000000", "1000000001", "too_large"],
  ["openingQuantity", "0", "-1", "invalid_quantity"],
  ["openingQuantity", "12", "12.5", "invalid_quantity"],
  ["openingUnitCost", "1000000000000.00", "1000000000000.01", "too_large"],
  ["openingUnitCost", "0", "-0.01", "invalid_decimal"],
  ["openingUnitCost", "50.25", "50.255", "invalid_decimal"],
  ["salesRevenue", "1000000000000", "1000000000000.01", "too_large"],
  ["salesRevenue", "0.01", "0.001", "invalid_decimal"],
  ["quantity", "1000000000", "1000000001", "too_large"],
  ["quantity", "1", "0", "invalid_quantity"],
  ["unitCost", "1000000000000.00", "1000000000000.01", "too_large"],
  ["unitCost", "0", "-0.01", "invalid_decimal"],
  // 19 code points but 21 UTF-16 units: only a count of units refuses it.
  ["label", `${"天".repeat(18)}😀`, `${"天".repeat(19)}😀`, "invalid_label"],
] as const;
type BoundField = (typeof inventoryBounds)[number][0];

const openingFields: readonly string[] = ["openingQuantity", "openingUnitCost", "salesRevenue"];
/** FA-8's opening and first purchase only, so no bound can run the stock short. */
const base = { ...fa8.inputs, movements: fa8.inputs.movements.slice(0, 1) };
/** The base with one field set; a movement field goes into its row 1. */
const withField = (field: BoundField, value: string) =>
  openingFields.includes(field)
    ? { ...base, [field]: value }
    : { ...base, movements: [{ ...base.movements[0], [field]: value }] };

describe("FA-8 field bounds (unit layer)", () => {
  it.each(inventoryBounds)("%s accepts %s and refuses %s", (field, last, first, code) => {
    expect(inventoryCostingFieldIssue(field, last)).toBeUndefined();
    expect(inventoryCostingFieldIssue(field, first)).toBe(code);
    expect(calculateInventoryCosting(withField(field, last))).toMatchObject({ status: "value" });
    const row = openingFields.includes(field) ? {} : { row: 1 };
    expect(calculateInventoryCosting(withField(field, first))).toEqual({
      status: "invalid",
      issues: [{ ...row, field, code }],
    });
    expect(inventoryCostingInputSchema.safeParse(withField(field, first)).success).toBe(false);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000"])(
    "refuses %j as an amount or a quantity",
    (text) => {
      expect(inventoryCostingFieldIssue("unitCost", text)).toBe("invalid_decimal");
      expect(inventoryCostingFieldIssue("quantity", text)).toBe("invalid_quantity");
    },
  );

  it("keeps spaces in a label of 20 units and refuses a blank one", () => {
    expect(inventoryCostingFieldIssue("label", " 3/1".padEnd(20, "天"))).toBeUndefined();
    expect(inventoryCostingFieldIssue("label", "   ")).toBe("invalid_label");
  });

  it("takes an issue only with an empty unit cost, and a purchase only with one", () => {
    const [, issueRow] = fa8.inputs.movements;
    const priced = { ...fa8.inputs, movements: [{ ...issueRow, unitCost: "1.00" }] };
    expect(inventoryCostingInputSchema.safeParse(priced).success).toBe(false);
    expect(calculateInventoryCosting(withField("unitCost", ""))).toMatchObject({
      issues: [{ row: 1, field: "unitCost", code: "invalid_decimal" }],
    });
  });

  it("refuses a sent result, any other extra field and an unknown kind", () => {
    for (const extra of [{ result: fa8.expected }, { note: "x" }])
      expect(inventoryCostingInputSchema.safeParse({ ...fa8.inputs, ...extra }).success).toBe(
        false,
      );
    const [first] = fa8.inputs.movements;
    for (const row of [
      { ...first, note: "x" },
      { ...first, kind: "return" },
    ])
      expect(
        inventoryCostingInputSchema.safeParse({ ...fa8.inputs, movements: [row] }).success,
      ).toBe(false);
  });

  it("leaves the 1..20 movement count to the calculation, up to 40 sent", () => {
    const [first] = fa8.inputs.movements;
    const sent = (count: number) => ({
      ...fa8.inputs,
      movements: Array.from({ length: count }, () => first),
    });
    for (const count of [0, 21, 40])
      expect(inventoryCostingInputSchema.safeParse(sent(count)).success).toBe(true);
    expect(inventoryCostingInputSchema.safeParse(sent(41)).success).toBe(false);
    expect(calculateInventoryCosting(sent(21))).toMatchObject({ status: "invalid" });
  });
});

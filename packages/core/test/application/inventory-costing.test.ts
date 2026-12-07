// FAMA-20 (D958) FA-8 hand-calculated constants. Every assertion names its layer: the exact layer
// is a pair of BigInts, the shown layer the result's two-place strings.
import { describe, expect, it } from "vitest";
import {
  calculateInventoryCosting,
  type InventoryCostingInputs,
  inventoryCostingExact,
  type InventoryMovement,
} from "@erp/core/contracts/inventory-costing";
import { fa8Contrasts, fa8InventoryCosting as fa8, fa8OverIssue } from "@erp/core/textbook";

type Ratio = { readonly n: bigint; readonly d: bigint };
/** Equal as numbers, whatever the fractions' terms. */
const same = (a: Ratio | undefined, n: bigint, d: bigint) => !!a && a.n * d === n * a.d;
const centsOf = (text: string) => BigInt(text.replace(".", ""));
const purchase = (quantity: string, unitCost = "1.00"): InventoryMovement => ({
  label: "购",
  kind: "purchase",
  quantity,
  unitCost,
});
const issue = (quantity: string): InventoryMovement => ({
  label: "发",
  kind: "issue",
  quantity,
  unitCost: "",
});
const withMovements = (movements: readonly InventoryMovement[], opening = "0") =>
  calculateInventoryCosting({ ...fa8.inputs, openingQuantity: opening, movements });

describe("FA-8 inventory costing, hand-calculated", () => {
  it("shows every figure in the scope's key order (shown layer)", () => {
    const result = calculateInventoryCosting(fa8.inputs);
    expect(result).toEqual(fa8.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa8.expected));
  });

  it("averages exactly: 2,600/49 a unit, 1,950,000/49 issued (exact layer)", () => {
    const exact = inventoryCostingExact(fa8.inputs);
    expect(same(exact.availableCost, 52_000n, 1n)).toBe(true);
    expect(same(exact.weightedUnitCost, 2_600n, 49n)).toBe(true);
    expect(same(exact.movingIssues[1]?.unitCost, 31_520n, 580n)).toBe(true);
    expect(same(exact.movingIssues[1]?.cost, 11_032_000n, 580n)).toBe(true);
  });

  it("rounds each figure once: a shown unit cost times the quantity is not the shown cost", () => {
    const { weightedAverage, movingAverage, issuedQuantity } = fa8.expected;
    // Shown layer: 53.06 × 750 = 39,795.00 ≠ 39,795.92; 54.34 × 350 = 19,019.00 ≠ 19,020.69.
    expect(centsOf(weightedAverage.unitCost) * BigInt(issuedQuantity)).toBe(centsOf("39795.00"));
    expect(weightedAverage.costOfGoodsSold).toBe("39795.92");
    expect(centsOf(movingAverage.issues[1]?.unitCost ?? "") * 350n).toBe(centsOf("19019.00"));
    expect(movingAverage.issues[1]?.cost).toBe("19020.69");
  });

  it("adds each method's shown cost of goods sold and ending inventory to 52,000.00", () => {
    const { fifo, weightedAverage, movingAverage, available } = fa8.expected;
    for (const method of [fifo, weightedAverage, movingAverage])
      expect(centsOf(method.costOfGoodsSold) + centsOf(method.endingInventory)).toBe(
        centsOf(available.cost),
      );
  });

  it.each(Object.entries(fa8Contrasts))("matches the %s contrast", (_name, contrast) => {
    expect(calculateInventoryCosting(contrast.inputs)).toEqual(contrast.expected);
  });

  it("orders the methods by the price trend: FIFO lowest when rising, highest when falling", () => {
    const sold = (inputs: InventoryCostingInputs) => {
      const result = calculateInventoryCosting(inputs);
      if (result.status !== "value") throw new Error("expected a value");
      const { fifo, weightedAverage, movingAverage } = result;
      return [fifo, movingAverage, weightedAverage].map((m) => Number(m.costOfGoodsSold));
    };
    const rising = sold(fa8.inputs);
    expect(rising).toEqual([...rising].sort((a, b) => a - b));
    const falling = sold(fa8Contrasts.fallingPrices.inputs);
    expect(falling).toEqual([...falling].sort((a, b) => b - a));
  });

  it("refuses an issue beyond the stock at its row, and nothing else", () => {
    expect(calculateInventoryCosting(fa8OverIssue)).toEqual({
      status: "invalid",
      issues: [{ row: 2, code: "insufficient_stock" }],
    });
  });
});

describe("FA-8 movement counts and edges", () => {
  it("takes one movement and twenty", () => {
    expect(withMovements([purchase("1")])).toMatchObject({ status: "value", issuedQuantity: "0" });
    const twenty = Array.from({ length: 20 }, (_v, at) => (at % 2 ? issue("1") : purchase("1")));
    expect(withMovements(twenty)).toMatchObject({ status: "value", endingQuantity: "0" });
  });

  it("refuses no movement and twenty-one as movements_out_of_range", () => {
    const outOfRange = { status: "invalid", issues: [{ code: "movements_out_of_range" }] };
    expect(withMovements([])).toEqual(outOfRange);
    expect(withMovements(Array.from({ length: 21 }, () => purchase("1")))).toEqual(outOfRange);
  });

  it("issues the opening stock alone and refuses one unit more", () => {
    expect(withMovements([issue("5")], "5")).toMatchObject({
      status: "value",
      endingQuantity: "0",
    });
    expect(withMovements([issue("6")], "5")).toEqual({
      status: "invalid",
      issues: [{ row: 1, code: "insufficient_stock" }],
    });
  });

  it("holds the largest values exactly", () => {
    const max = "1000000000000.00";
    const largest = Array.from({ length: 20 }, (_v, at) =>
      at < 19 ? purchase("1000000000", max) : issue("1000000000"),
    );
    const result = calculateInventoryCosting({
      openingQuantity: "1000000000",
      openingUnitCost: max,
      movements: largest,
      salesRevenue: max,
    });
    expect(result).toMatchObject({
      available: { quantity: "20000000000", cost: "20000000000000000000000.00" },
      fifo: {
        costOfGoodsSold: "1000000000000000000000.00",
        grossProfit: "-999999999000000000000.00",
      },
      weightedAverage: { unitCost: "1000000000000.00" },
      movingAverage: { endingInventory: "19000000000000000000000.00" },
    });
  });

  it("reports each broken field with its row, and skips the stock check then", () => {
    const broken = [
      { label: " ", kind: "issue", quantity: "0", unitCost: "1.00" },
      { label: "x", kind: "purchase", quantity: "9", unitCost: "" },
    ] as const;
    expect(withMovements(broken)).toEqual({
      status: "invalid",
      issues: [
        { row: 1, field: "label", code: "invalid_label" },
        { row: 1, field: "quantity", code: "invalid_quantity" },
        { row: 1, field: "unitCost", code: "unit_cost_on_issue" },
        { row: 2, field: "unitCost", code: "invalid_decimal" },
      ],
    });
  });
});

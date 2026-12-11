// FAMA-20 (D958) FA-8 hand-calculated constants. Every assertion names its layer: the exact layer
// is a pair of BigInts, the shown layer the result's two-place strings.
import { describe, expect, it } from "vitest";
import {
  calculateInventoryCosting,
  type InventoryCostingInputs,
  inventoryCostingClaims,
  inventoryCostingExact,
  type InventoryMovement,
} from "@erp/core/contracts/inventory-costing";
import { inventoryCostingClaimsInstruction } from "../../src/application/ai-interpret-scopes/inventory-costing.ts";
import { fa8Contrasts, fa8InventoryCosting as fa8, fa8OverIssue } from "@erp/core/textbook";
import { constantPrice, noIssue } from "../../../infra/test/support/audit-10-counterexamples.ts";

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

describe("FA-8 claims (AUDIT-03, D1145)", () => {
  const claimsOf = (result: ReturnType<typeof calculateInventoryCosting>) => {
    if (result.status === "invalid") throw new Error("the inputs are valid");
    return inventoryCostingClaims(result);
  };
  /** 10 at 10.00, buy 10 at 20.00, issue 5, buy 10 at 10.00, issue 10. */
  const partialTie = calculateInventoryCosting({
    ...fa8.inputs,
    openingQuantity: "10",
    openingUnitCost: "10.00",
    movements: [purchase("10", "20.00"), issue("5"), purchase("10", "10.00"), issue("10")],
  });

  it("ranks first in, first out as the only lowest or the only highest", () => {
    expect(claimsOf(calculateInventoryCosting(fa8.inputs))).toEqual({
      pageRanks: { fifo: "lowest", weightedAverage: "highest" },
      fifoPosition: "uniqueLowest",
      noneIssued: false,
    });
    expect(claimsOf(calculateInventoryCosting(fa8Contrasts.fallingPrices.inputs))).toEqual({
      pageRanks: { fifo: "highest", weightedAverage: "lowest" },
      fifoPosition: "uniqueHighest",
      noneIssued: false,
    });
  });

  it("marks both tied methods lowest while first in, first out is neither", () => {
    // Costs of goods sold: FIFO 200.00 = weighted average 200.00 < moving average 205.00.
    const result = partialTie;
    if (result.status === "invalid") throw new Error("the inputs are valid");
    expect(result.fifo.costOfGoodsSold).toBe("200.00");
    expect(result.weightedAverage.costOfGoodsSold).toBe("200.00");
    expect(result.movingAverage.costOfGoodsSold).toBe("205.00");
    expect(claimsOf(result)).toEqual({
      pageRanks: { fifo: "lowest", weightedAverage: "lowest", movingAverage: "highest" },
      fifoPosition: "neither",
      noneIssued: false,
    });
  });

  it("marks nothing when the three costs are equal", () => {
    const equal = claimsOf(withMovements([purchase("10"), issue("4")]));
    expect(equal).toEqual({ pageRanks: {}, fifoPosition: "neither", noneIssued: false });
  });

  it("lists the page's lowest and highest in the instruction, or that they are equal", () => {
    const tied = inventoryCostingClaimsInstruction(claimsOf(partialTie));
    expect(tied).toContain("The lowest cost of goods sold is fifo, weightedAverage;");
    expect(tied).toContain("the highest is movingAverage.");
    const equal = claimsOf(withMovements([purchase("10"), issue("4")]));
    expect(inventoryCostingClaimsInstruction(equal)).toContain(
      "call none of them the lowest or the highest",
    );
  });
});

// AUDIT-10 (D1159, FA8-1): `noneIssued` from the integer string `issuedQuantity`, and the claim
// it gives the instruction.
describe("FA-8 noneIssued (AUDIT-10)", () => {
  const claimsOf = (inputs: Parameters<typeof calculateInventoryCosting>[0]) => {
    const result = calculateInventoryCosting(inputs);
    if (result.status === "invalid") throw new Error("the inputs are valid");
    return inventoryCostingClaims(result);
  };
  const noneIssuedClaim =
    "No units are issued this month, so the three costs of goods sold are all 0.00; call none of them the lowest or the highest.";
  const equalClaim =
    "The three costs of goods sold are equal; call none of them the lowest or the highest.";

  it("is true only when no unit is issued", () => {
    expect(claimsOf(noIssue)).toEqual({ pageRanks: {}, fifoPosition: "neither", noneIssued: true });
    expect(claimsOf(constantPrice).noneIssued).toBe(false);
  });

  it("says why the costs are equal when nothing is issued, and nothing more otherwise", () => {
    expect(inventoryCostingClaimsInstruction(claimsOf(noIssue))).toBe(
      `Claims allowed for this result: ${noneIssuedClaim}`,
    );
    expect(inventoryCostingClaimsInstruction(claimsOf(constantPrice))).toBe(
      `Claims allowed for this result: ${equalClaim}`,
    );
    const ranked = inventoryCostingClaimsInstruction(claimsOf(fa8.inputs));
    expect(ranked).toBe(
      "Claims allowed for this result: The lowest cost of goods sold is fifo; the highest is weightedAverage.",
    );
  });
});

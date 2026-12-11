// FAMA-22 (D979) FA-9 hand-calculated constants. Every amount is whole cents, so the exact and the
// shown layers are the same: each assertion compares the result's two-place strings.
import { describe, expect, it } from "vitest";
import {
  calculateInventoryWriteDown,
  type InventoryWriteDownItem,
  inventoryWriteDownAnswerClaims,
  inventoryWriteDownClaims,
  inventoryWriteDownJournal,
} from "@erp/core/contracts/inventory-write-down";
import {
  fa9AllowanceAboveCost,
  fa9Contrasts,
  fa9InventoryWriteDown as fa9,
  fa9JournalPreview,
} from "@erp/core/textbook";
import {
  noImpairment,
  zeroCostNegativeNrv,
} from "../../../infra/test/support/audit-10-counterexamples.ts";

const item = (cost: string, existingAllowance = "0.00", sellingPrice = "0.00") => ({
  label: "样品",
  cost,
  sellingPrice,
  costToComplete: "0.00",
  sellingCosts: "0.00",
  existingAllowance,
});
const only = (items: readonly InventoryWriteDownItem[]) => calculateInventoryWriteDown({ items });

describe("FA-9 inventory write-down, hand-calculated", () => {
  it("shows every figure in the scope's key order", () => {
    const result = calculateInventoryWriteDown(fa9.inputs);
    expect(result).toEqual(fa9.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa9.expected));
  });

  it("needs 7,836.45 item by item though the totals show no shortfall", () => {
    expect(calculateInventoryWriteDown(fa9.inputs)).toMatchObject({
      totals: { requiredAllowance: "7836.45" },
      aggregateShortfall: "0.00",
    });
  });

  it("previews one journal line for each item that provides or reverses", () => {
    expect(inventoryWriteDownJournal(fa9.expected.items)).toEqual(fa9JournalPreview);
  });

  it.each(Object.entries(fa9Contrasts))(
    "matches the %s contrast",
    (_name, { inputs, expected }) => {
      expect(calculateInventoryWriteDown(inputs)).toEqual(expected);
    },
  );

  it("refuses an allowance above the item's cost as a row rule", () => {
    expect(calculateInventoryWriteDown(fa9AllowanceAboveCost.inputs)).toEqual(
      fa9AllowanceAboveCost.expected,
    );
  });
});

describe("FA-9 item counts and edges", () => {
  it("takes one item and eight", () => {
    expect(only([item("100.00", "0.00", "90.00")])).toMatchObject({
      totals: { requiredAllowance: "10.00" },
    });
    const eight = Array.from({ length: 8 }, () => item("100.00", "0.00", "90.00"));
    expect(only(eight)).toMatchObject({ status: "value", totals: { requiredAllowance: "80.00" } });
  });

  it("refuses no item and nine as items_out_of_range", () => {
    expect(only([])).toEqual({ status: "invalid", issues: [{ code: "items_out_of_range" }] });
    const nine = Array.from({ length: 9 }, () => item("1.00"));
    expect(only(nine)).toEqual({ status: "invalid", issues: [{ code: "items_out_of_range" }] });
  });

  it("holds eight items at the largest values exactly", () => {
    const largest = {
      label: "上限",
      cost: "1000000000000.00",
      sellingPrice: "0.00",
      costToComplete: "1000000000000.00",
      sellingCosts: "999999999999.99",
      existingAllowance: "999999999999.99",
    };
    expect(only(Array.from({ length: 8 }, () => largest))).toMatchObject({
      totals: {
        cost: "8000000000000.00",
        netRealizableValue: "-15999999999999.92",
        requiredAllowance: "8000000000000.00",
        existingAllowance: "7999999999999.92",
        adjustment: { direction: "provision", amount: "0.08" },
        carryingAmount: "0.00",
      },
      aggregateShortfall: "23999999999999.92",
    });
  });

  it("accepts an allowance equal to cost and refuses one cent more", () => {
    expect(only([item("10.00", "10.00")])).toMatchObject({
      items: [{ requiredAllowance: "10.00", adjustment: { direction: "none", amount: "0.00" } }],
    });
    expect(only([item("10.00", "10.01")])).toEqual({
      status: "invalid",
      issues: [{ row: 1, field: "existingAllowance", code: "allowance_exceeds_cost" }],
    });
  });

  it("reports broken fields with their rows and skips the row rule on them", () => {
    expect(only([{ ...item("x", "1.00"), label: " " }, item("1.00", "1.001")])).toEqual({
      status: "invalid",
      issues: [
        { row: 1, field: "label", code: "invalid_label" },
        { row: 1, field: "cost", code: "invalid_decimal" },
        { row: 2, field: "existingAllowance", code: "invalid_decimal" },
      ],
    });
  });
});

describe("FA-9 claims (AUDIT-03, D1145 ②)", () => {
  const claimsOf = (inputs: { readonly items: readonly InventoryWriteDownItem[] }) => {
    const result = calculateInventoryWriteDown(inputs);
    if (result.status === "invalid") throw new Error("the inputs are valid");
    return inventoryWriteDownClaims(result);
  };

  it("says nothing is adjusted only when no item is", () => {
    expect(claimsOf(fa9Contrasts.noAdjustment.inputs).noItemAdjusted).toBe(true);
    expect(claimsOf(fa9.inputs).noItemAdjusted).toBe(false);
  });

  it("calls a zero net total an offset when an item is still adjusted", () => {
    // 甲 provides 10,000.00 and 乙 reverses 10,000.00: the totals are not adjusted.
    expect(claimsOf(fa9Contrasts.netOffset.inputs)).toEqual({
      noItemAdjusted: false,
      netOffset: true,
    });
    expect(claimsOf(fa9Contrasts.noAdjustment.inputs).netOffset).toBe(false);
    expect(claimsOf(fa9.inputs).netOffset).toBe(false);
  });
});

// AUDIT-05 (D1152, FA9-1): the totals' shortfall against the items' required allowance, in cents.
describe("FA-9 answer claims (AUDIT-05)", () => {
  const compare = (items: readonly InventoryWriteDownItem[]) => {
    const result = calculateInventoryWriteDown({ items });
    if (result.status !== "value") throw new Error(JSON.stringify(result));
    return inventoryWriteDownAnswerClaims(result).aggregateVsItemised;
  };
  const withNrv = (cost: string, sellingPrice: string, sellingCosts = "0.00") => ({
    ...item(cost, "0.00", sellingPrice),
    sellingCosts,
  });

  it("is less when other items' headroom absorbs a write-down (the sample)", () => {
    expect(compare(fa9.inputs.items)).toBe("less");
  });

  it("is equal for one item, for every item written down and for no shortfall", () => {
    expect(compare([withNrv("1000.00", "800.00")])).toBe("equal");
    expect(compare([withNrv("1000.00", "800.00"), withNrv("500.00", "450.00")])).toBe("equal");
    expect(compare([withNrv("1000.00", "1200.00")])).toBe("equal");
  });

  it("is greater when a net realizable value is negative: 5200.00 against 5000.00", () => {
    expect(compare([withNrv("5000.00", "0.00", "200.00")])).toBe("greater");
  });
});

// AUDIT-10 (D1159, FA9-2): no allowance required and none held, in cents.
describe("FA-9 noWriteDown (AUDIT-10)", () => {
  const noWriteDown = (inputs: { readonly items: readonly InventoryWriteDownItem[] }) => {
    const result = calculateInventoryWriteDown(inputs);
    if (result.status !== "value") throw new Error(JSON.stringify(result));
    return inventoryWriteDownAnswerClaims(result).noWriteDown;
  };

  it("is true when nothing is required or held, even for a negative net realizable value", () => {
    expect(noWriteDown(noImpairment)).toBe(true);
    expect(noWriteDown(zeroCostNegativeNrv)).toBe(true);
  });

  it("is false when an allowance is required or held", () => {
    expect(noWriteDown(fa9Contrasts.noAdjustment.inputs)).toBe(false);
    expect(noWriteDown(fa9.inputs)).toBe(false);
  });
});

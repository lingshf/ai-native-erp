// FAMA-19 (D945) AC 1: MA-9's hand-calculated figures (shown layer), the two layers of the minimum
// price, the profit comparison (exact layer) and the three contrast cases.
import { describe, expect, it } from "vitest";
import { calculateSpecialOrder, specialOrderExact } from "@erp/core/contracts/special-order";
import { ma9Contrasts, ma9MinimumPriceLayers, ma9SpecialOrder as ma9 } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

describe("MA-9 special order", () => {
  it("matches every hand-calculated figure, keys in order (shown layer)", () => {
    const result = calculateSpecialOrder(ma9.inputs);
    expect(result).toEqual(ma9.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma9.expected));
  });

  it("keeps the minimum price exact and rounds it once to 221.43", () => {
    // Exact layer: 465,000.00 ÷ 2,100, in cents per unit.
    const exact = specialOrderExact(ma9.inputs).minimumPrice;
    expect(exact).toEqual({ n: cents(ma9MinimumPriceLayers.exactRelevantCost), d: 2100n });
    // Shown layer: 221.43 × 2,100 = 465,003.00, not the exact 465,000.00.
    const shown = cents(ma9.expected.minimumPrice) * 2100n;
    expect(shown).toBe(cents(ma9MinimumPriceLayers.shownPriceTimesUnits));
    expect(shown).not.toBe(exact.n);
  });

  it("charges the same fixed cost in both columns; their difference is the incremental profit", () => {
    // Exact layer, in cents.
    const exact = specialOrderExact(ma9.inputs);
    expect(exact.fixedCost).toBe(60000000n);
    expect(exact.profitWithOrder - exact.profitWithoutOrder).toBe(exact.incrementalProfit);
    expect(exact.incrementalProfit).toBe(-300000n);
  });

  it.each(Object.entries(ma9Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(calculateSpecialOrder(contrast.inputs)).toEqual(contrast.expected);
  });
});

describe("MA-9 capacity bounds", () => {
  const order = (orderUnits: string, more = {}) =>
    calculateSpecialOrder({ ...ma9.inputs, orderUnits, ...more });

  it("displaces nothing at the spare capacity and one unit beyond it", () => {
    expect(order("1500")).toMatchObject({ displacedUnits: "0" });
    expect(order("1501")).toMatchObject({ displacedUnits: "1" });
  });

  it("calculates an order of the whole capacity and refuses one unit more", () => {
    expect(order("10000")).toMatchObject({ status: "value", displacedUnits: "8500" });
    expect(order("10001")).toEqual({
      status: "invalid",
      issues: [{ field: "orderUnits", code: "order_exceeds_capacity" }],
    });
  });

  it("calculates regular sales at capacity and refuses one unit more", () => {
    expect(order("2100", { regularUnits: "10000" })).toMatchObject({ spareCapacity: "0" });
    expect(order("2100", { regularUnits: "10001" })).toEqual({
      status: "invalid",
      issues: [{ field: "regularUnits", code: "regular_exceeds_capacity" }],
    });
  });

  it("refuses an order of no units", () => {
    expect(order("0")).toEqual({
      status: "invalid",
      issues: [{ field: "orderUnits", code: "zero_order_units" }],
    });
  });

  it("neither overflows nor loses precision with every field at its upper bound", () => {
    const top = {
      capacityUnits: "1000000000",
      regularUnits: "1000000000",
      regularPrice: "1000000000000.00",
      unitVariableCost: "1000000000000.00",
      fixedCost: "1000000000000.00",
      orderUnits: "1000000000",
      orderPrice: "1000000000000.00",
      specificFixedCost: "1000000000000.00",
    };
    expect(calculateSpecialOrder(top)).toEqual({
      status: "value",
      spareCapacity: "0",
      displacedUnits: "1000000000",
      incremental: {
        revenue: "1000000000000000000000.00",
        variableCost: "1000000000000000000000.00",
        specificFixedCost: "1000000000000.00",
        opportunityCost: "0.00",
        profit: "-1000000000000.00",
      },
      decision: "reject",
      minimumPrice: "1000000001000.00",
      profit: {
        fixedCost: "1000000000000.00",
        withoutOrder: "-1000000000000.00",
        withOrder: "-2000000000000.00",
      },
    });
  });
});

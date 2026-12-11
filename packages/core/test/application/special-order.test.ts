// FAMA-19 (D945) AC 1: MA-9's hand-calculated figures (shown layer), the two layers of the minimum
// price, the profit comparison (exact layer) and the three contrast cases.
import { describe, expect, it } from "vitest";
import { interpretInstruction } from "@erp/core/application";
import {
  calculateSpecialOrder,
  type SpecialOrderInputs,
  specialOrderClaims,
  specialOrderExact,
} from "@erp/core/contracts/special-order";
import { specialOrderScope } from "../../src/application/ai-interpret-scopes/special-order.ts";
import { ma9Contrasts, ma9MinimumPriceLayers, ma9SpecialOrder as ma9 } from "@erp/core/textbook";
import {
  specialOrderPriceBelow,
  specialOrderPriceBelowAccepted,
  specialOrderPriceEqual,
  specialOrderPriceEqualFits,
} from "../support/audit-12-inputs.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
/** AUDIT-08: the regular sales displaced beyond capacity earn exactly no margin. */
const zeroMargin: SpecialOrderInputs = { ...ma9.inputs, regularPrice: "180.00" };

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

describe("MA-9 claims (AUDIT-02, D1144)", () => {
  const claimsOf = (inputs: SpecialOrderInputs) => {
    const result = calculateSpecialOrder(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return specialOrderClaims(result);
  };

  it("is within capacity only when no regular units are displaced", () => {
    expect(claimsOf(ma9Contrasts.noDisplacement.inputs).withinCapacity).toBe(true);
    expect(claimsOf(ma9.inputs).withinCapacity).toBe(false);
  });

  it("has a negative opportunity cost only when the displaced sales lost money", () => {
    expect(claimsOf(ma9Contrasts.negativeMargin.inputs).negativeOpportunity).toBe(true);
    expect(claimsOf(ma9.inputs).negativeOpportunity).toBe(false);
    // An opportunity cost of exactly zero is not negative.
    expect(claimsOf(ma9Contrasts.noDisplacement.inputs).negativeOpportunity).toBe(false);
  });

  // AUDIT-08 (D1158 ④): displaced sales that earn no margin cost nothing to give up.
  it("has a zero opportunity cost only beyond capacity with an opportunity cost of exactly 0", () => {
    expect(claimsOf(zeroMargin).zeroOpportunity).toBe(true);
    expect(claimsOf(ma9.inputs).zeroOpportunity).toBe(false);
    expect(claimsOf(ma9Contrasts.negativeMargin.inputs).zeroOpportunity).toBe(false);
    expect(claimsOf(ma9Contrasts.noDisplacement.inputs).zeroOpportunity).toBe(false);
  });
});

describe("MA-9 price against variable cost (AUDIT-12 MA9-6, D1161)", () => {
  const priceOf = (inputs: SpecialOrderInputs) => {
    const result = calculateSpecialOrder(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return { decision: result.decision, price: specialOrderClaims(result).priceVsVariableCost };
  };

  it("is above on the sample", () => {
    expect(priceOf(ma9.inputs).price).toBe("above");
  });

  it("is equal at a price of the unit variable cost, whatever the decision", () => {
    expect(priceOf(specialOrderPriceEqual)).toEqual({
      decision: "reject",
      price: "equal",
    });
    expect(priceOf(specialOrderPriceEqualFits)).toEqual({
      decision: "indifferent",
      price: "equal",
    });
  });

  it("is below under the unit variable cost, even when accepting pays", () => {
    expect(priceOf(specialOrderPriceBelow)).toEqual({
      decision: "reject",
      price: "below",
    });
    expect(priceOf(specialOrderPriceBelowAccepted)).toEqual({
      decision: "accept",
      price: "below",
    });
  });
});

describe("MA-9 Copilot claim (AUDIT-02, D1144)", () => {
  const sentence = "the displaced regular sales were themselves loss-making";
  const claimFor = (inputs: SpecialOrderInputs) =>
    specialOrderScope.claims({
      scope: "specialOrder",
      teaching: false,
      language: "en",
      inputs,
      result: calculateSpecialOrder(inputs),
    });

  it("adds the loss-making sentence only when the opportunity cost is negative", () => {
    expect(claimFor(ma9Contrasts.negativeMargin.inputs)).toContain(sentence);
    expect(claimFor(ma9.inputs)).toBe("");
  });

  it("keeps the claim unchanged when the opportunity cost is 0 (AUDIT-08, D1158)", () => {
    expect(claimFor(zeroMargin)).toBe("");
  });

  it("no longer says it in the fixed instruction", () => {
    expect(interpretInstruction(true, "specialOrder")).not.toContain(sentence);
  });
});

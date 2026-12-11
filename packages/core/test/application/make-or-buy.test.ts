// FAMA-21 (D959) AC 1–2: MA-10's hand-calculated figures (shown layer), the two layers of the
// maximum price, the two contrast cases and the bounds of the calculation.
import { describe, expect, it } from "vitest";
import {
  calculateMakeOrBuy,
  type MakeOrBuyInputs,
  makeOrBuyClaims,
  makeOrBuyExact,
} from "@erp/core/contracts/make-or-buy";
import { ma10Contrasts, ma10MakeOrBuy as ma10, ma10MaximumPriceLayers } from "@erp/core/textbook";
import { makeOrBuyGaps } from "../support/audit-08-inputs.ts";
import {
  makeOrBuyNoIncome,
  makeOrBuySavingAboveIncome,
  makeOrBuySavingEqualsIncome,
} from "../support/audit-12-inputs.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));

describe("MA-10 make or buy", () => {
  it("matches every hand-calculated figure, keys in order (shown layer)", () => {
    const result = calculateMakeOrBuy(ma10.inputs);
    expect(result).toEqual(ma10.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma10.expected));
  });

  it("keeps the maximum price exact and rounds it once to 79.86", () => {
    // Exact layer: 878,500.00 ÷ 11,000, in cents per unit.
    const exact = makeOrBuyExact(ma10.inputs).maximumPurchasePrice;
    expect(exact).toEqual({ n: cents(ma10MaximumPriceLayers.exactRelevantCost), d: 11000n });
    // Shown layer: 79.86 × 11,000 = 878,460.00, not the exact 878,500.00.
    const shown = cents(ma10.expected.maximumPurchasePrice) * 11000n;
    expect(shown).toBe(cents(ma10MaximumPriceLayers.shownPriceTimesUnits));
    expect(shown).not.toBe(exact.n);
  });

  it.each(Object.entries(ma10Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(calculateMakeOrBuy(contrast.inputs)).toEqual(contrast.expected);
  });

  it("decides make without rent although the full unit cost 91.32 is above the price 78.00", () => {
    const result = calculateMakeOrBuy(ma10Contrasts.noRental.inputs);
    expect(result).toMatchObject({ decision: "make", fullCost: { unitCost: "91.32" } });
    expect(cents("91.32")).toBeGreaterThan(cents(ma10.inputs.purchasePrice));
  });
});

describe("MA-10 calculation bounds", () => {
  it("calculates one required unit", () => {
    expect(calculateMakeOrBuy({ ...ma10.inputs, requiredUnits: "1" })).toMatchObject({
      status: "value",
      make: { variableCost: "69.50", relevantCost: "114069.50" },
      buy: { purchaseCost: "78.00" },
      difference: "-113991.50",
      decision: "buy",
      maximumPurchasePrice: "114069.50",
    });
  });

  it("keeps the decision and the difference when the allocated cost goes from 0 to its bound", () => {
    for (const allocatedFixedCost of ["0", "1000000000000.00"]) {
      const result = calculateMakeOrBuy({ ...ma10.inputs, allocatedFixedCost });
      expect(result).toMatchObject({ difference: "-20500.00", decision: "buy" });
    }
  });

  it("neither overflows nor loses precision with every field at its upper bound", () => {
    const top = "1000000000000.00";
    const inputs = {
      requiredUnits: "1000000000",
      directMaterials: top,
      directLabor: top,
      variableOverhead: top,
      avoidableFixedCost: top,
      allocatedFixedCost: top,
      purchasePrice: top,
      idleCapacityIncome: top,
    };
    expect(calculateMakeOrBuy(inputs)).toEqual({
      status: "value",
      make: {
        variableCost: "3000000000000000000000.00",
        avoidableFixedCost: top,
        opportunityCost: top,
        relevantCost: "3000000002000000000000.00",
      },
      buy: { purchaseCost: "1000000000000000000000.00" },
      difference: "-2000000002000000000000.00",
      decision: "buy",
      maximumPurchasePrice: "3000000002000.00",
      fullCost: {
        allocatedFixedCost: top,
        total: "3000000002000000000000.00",
        unitCost: "3000000002000.00",
      },
    });
  });
});

describe("MA-10 claims (AUDIT-08, D1158 ④)", () => {
  const gapOf = (inputs: MakeOrBuyInputs) => {
    const result = calculateMakeOrBuy(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return makeOrBuyClaims(result).fullCostGap;
  };

  it("names what the full unit cost adds to the purchase comparison", () => {
    expect(gapOf(ma10.inputs)).toBe("allocated");
    expect(gapOf(makeOrBuyGaps.allocated)).toBe("allocated");
    expect(gapOf(makeOrBuyGaps.opportunityOnly)).toBe("opportunityOnly");
    expect(gapOf(makeOrBuyGaps.none)).toBe("none");
  });

  it("decides to make from the exact difference while both unit amounts show 77.14", () => {
    const result = calculateMakeOrBuy(makeOrBuyGaps.none);
    if (result.status !== "value") throw new Error("the inputs are valid");
    expect([result.fullCost.unitCost, result.maximumPurchasePrice]).toEqual(["77.14", "77.14"]);
    expect([result.difference, result.decision]).toEqual(["40.00", "make"]);
  });
});

describe("MA-10 buy saving source (AUDIT-12 MA10-3, D1161)", () => {
  const sourceOf = (inputs: MakeOrBuyInputs) => {
    const result = calculateMakeOrBuy(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return { decision: result.decision, source: makeOrBuyClaims(result).buySavingSource };
  };

  it("exceeds on the sample, where the idle capacity's income outweighs the saving", () => {
    expect(sourceOf(ma10.inputs)).toEqual({ decision: "buy", source: "exceeds" });
  });

  it("equals when the income is exactly the saving", () => {
    expect(sourceOf(makeOrBuySavingEqualsIncome)).toEqual({
      decision: "buy",
      source: "equals",
    });
  });

  it("is null when the income is below the saving or there is no income", () => {
    expect(sourceOf(makeOrBuySavingAboveIncome)).toEqual({
      decision: "buy",
      source: null,
    });
    expect(sourceOf(makeOrBuyNoIncome)).toEqual({
      decision: "buy",
      source: null,
    });
  });

  it("is null unless the decision is buy", () => {
    expect(sourceOf(ma10Contrasts.noRental.inputs).source).toBeNull();
    expect(sourceOf(ma10Contrasts.indifferent.inputs).source).toBeNull();
  });
});

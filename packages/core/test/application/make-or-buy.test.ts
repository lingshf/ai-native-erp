// FAMA-21 (D959) AC 1–2: MA-10's hand-calculated figures (shown layer), the two layers of the
// maximum price, the two contrast cases and the bounds of the calculation.
import { describe, expect, it } from "vitest";
import { calculateMakeOrBuy, makeOrBuyExact } from "@erp/core/contracts/make-or-buy";
import { ma10Contrasts, ma10MakeOrBuy as ma10, ma10MaximumPriceLayers } from "@erp/core/textbook";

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

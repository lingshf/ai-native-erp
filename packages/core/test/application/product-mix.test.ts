// FAMA-24 (D993) AC 1: MA-12's hand-calculated figures (shown layer) and the task book's contrast
// cases 1–5 and 3b, every key and its order; plus the identities that tie the figures together.
import { describe, expect, it } from "vitest";
import {
  calculateProductMix,
  type ProductMixInputs,
  productMixClaims,
} from "@erp/core/contracts/product-mix";
import { ma12Contrasts, ma12ProductMix as ma12 } from "@erp/core/textbook";
import { interpretInstruction } from "@erp/core/application";
import { productMixZeroAndNegative, productMixZeroOnly } from "../support/audit-12-inputs.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
const cases = [["sample", ma12], ...Object.entries(ma12Contrasts)] as const;

describe("MA-12 product mix", () => {
  it("matches every hand-calculated figure, keys in order (shown layer)", () => {
    const result = calculateProductMix(ma12.inputs);
    expect(result).toEqual(ma12.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma12.expected));
  });

  it.each(Object.entries(ma12Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const result = calculateProductMix(contrast.inputs);
    expect(result).toEqual(contrast.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });

  it.each(cases)("%s: profit less the contrast's profit is the signed difference", (_, sample) => {
    const { totals, byUnitContribution } = sample.expected;
    const difference = cents(totals.profit) - cents(byUnitContribution.profit);
    expect(difference).toBe(cents(byUnitContribution.difference));
    expect(cents(totals.hoursUsed) + cents(totals.idleHours)).toBe(cents(sample.inputs.capacity));
  });

  it("gives null for the next product only when every positive product's demand is met", () => {
    const { allDemandMet, allMetWithNegative, negativeMargin } = ma12Contrasts;
    expect(calculateProductMix(allDemandMet.inputs)).toMatchObject({
      totals: { nextContributionPerHour: null, extraHourContribution: "0.00" },
    });
    // 3b: the loss-maker's demand of 100 is unmet, yet null still holds.
    const withLoss = calculateProductMix(allMetWithNegative.inputs);
    expect(withLoss).toMatchObject({ totals: { nextContributionPerHour: null } });
    expect(withLoss.status === "value" && withLoss.products[3]).toMatchObject({
      rank: null,
      quantity: 0,
      demandMet: false,
      negativeMargin: true,
    });
    expect(calculateProductMix(negativeMargin.inputs)).toMatchObject({
      totals: { nextContributionPerHour: "20.00" },
    });
  });

  it("reports the approximation apart from what one more hour actually adds", () => {
    const { oneHourShort, rankingNotOptimal, approximationNotIncrement } = ma12Contrasts;
    expect(calculateProductMix(oneHourShort.inputs)).toMatchObject({
      totals: { nextContributionPerHour: "20.00", extraHourContribution: "50.00" },
    });
    expect(calculateProductMix(rankingNotOptimal.inputs)).toMatchObject({
      totals: { nextContributionPerHour: "2.67", extraHourContribution: "0.00" },
      byUnitContribution: { difference: "-2.00" },
    });
    expect(calculateProductMix(approximationNotIncrement.inputs)).toMatchObject({
      totals: { nextContributionPerHour: "3.00", extraHourContribution: "0.00" },
    });
  });

  it("leaves the ranking alone when the fixed costs change", () => {
    for (const fixedCosts of ["0.00", "1000000000000.00"]) {
      const result = calculateProductMix({ ...ma12.inputs, fixedCosts });
      expect(result.status === "value" && result.products.map(({ rank }) => rank)).toEqual([
        2, 3, 1,
      ]);
    }
  });
});

describe("MA-12 claims (AUDIT-02, D1144)", () => {
  const notOptimal = (inputs: ProductMixInputs) => {
    const result = calculateProductMix(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return productMixClaims(result).rankingNotOptimal;
  };

  it("says the ranking is not optimal only when ranking by the unit earns more", () => {
    expect(notOptimal(ma12Contrasts.rankingNotOptimal.inputs)).toBe(true);
    expect(notOptimal(ma12.inputs)).toBe(false);
    // Both rankings earning the same is not "not optimal".
    expect(notOptimal(ma12Contrasts.approximationNotIncrement.inputs)).toBe(false);
  });
});

// AUDIT-12 (D1161) MA12-2: `negativeMargin` covers a zero unit contribution as well.
describe("MA-12 not-positive margins (AUDIT-12)", () => {
  const marginsOf = (inputs: ProductMixInputs) => {
    const result = calculateProductMix(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return productMixClaims(result).notPositiveMargins;
  };
  it("is none when every product has a positive margin", () => {
    expect(marginsOf(ma12.inputs)).toBe("none");
  });

  it("is zeroOnly when the only such product earns exactly zero", () => {
    expect(marginsOf(productMixZeroOnly)).toBe("zeroOnly");
  });

  it("is negativeOnly when such products are all below zero", () => {
    expect(marginsOf(ma12Contrasts.negativeMargin.inputs)).toBe("negativeOnly");
    expect(marginsOf(ma12Contrasts.allMetWithNegative.inputs)).toBe("negativeOnly");
  });

  it("is both with one product at zero and one below", () => {
    expect(marginsOf(productMixZeroAndNegative)).toBe("both");
  });

  it("tells the model a zero unit contribution changes no profit and is not negative", () => {
    expect(interpretInstruction(true, "productMix")).toContain(
      "`negativeMargin` is true when `unitContribution` is not positive, zero included, and such a product is not produced: when its `unitContribution` is 0.00 say producing it would not change profit, and call a margin negative only when it is below zero.",
    );
    expect(interpretInstruction(true, "productMix")).not.toContain(
      "with `negativeMargin` is not produced",
    );
  });
});

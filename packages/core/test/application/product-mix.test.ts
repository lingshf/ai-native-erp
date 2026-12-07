// FAMA-24 (D993) AC 1: MA-12's hand-calculated figures (shown layer) and the task book's contrast
// cases 1–5 and 3b, every key and its order; plus the identities that tie the figures together.
import { describe, expect, it } from "vitest";
import { calculateProductMix } from "@erp/core/contracts/product-mix";
import { ma12Contrasts, ma12ProductMix as ma12 } from "@erp/core/textbook";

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

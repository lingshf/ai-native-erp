// FAMA-56 (D1195) AC 1–2: MA-23's hand-calculated sample and contrasts a–m and o–r to the 0.01 in
// every key and its order, with the rounding order each case locks — components rounded first
// (g, q), half away from zero (m), the tax shield on the exact weight and not a difference of
// shown WACCs (o, r), the DDM estimate showing as g (p), shown weights adding to 100.00 (k) — and
// an explicit witness for each of the nine claim combinations.
import { ma23Contrasts as contrasts, ma23CostOfCapital as ma23 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimLine, everyCombination, figuresOf } from "../support/cost-of-capital.ts";

const cases = [["sample", ma23], ...Object.entries(contrasts)] as const;
const shownSum = (debtWeight: string, equityWeight: string) =>
  (Number(debtWeight) * 100 + Number(equityWeight) * 100) / 100;

describe("MA-23 weighted average cost of capital", () => {
  it.each(cases)(
    "%s matches every hand-calculated figure, keys in order",
    (_, { inputs, expected }) => {
      expect(JSON.stringify(figuresOf(inputs))).toBe(JSON.stringify(expected));
    },
  );

  it("o: the tax shield 0.59 is not the difference of the shown WACCs, 8.50 − 7.90", () => {
    const figures = figuresOf(contrasts.shieldNotDifference.inputs);
    expect(figures.taxShield).toBe("0.59");
    expect(figures.waccCapm).toBe("7.90");
  });

  it("r: the tax shield uses the exact weight 1/14, not the shown 7.14%", () => {
    const figures = figuresOf(contrasts.exactWeight.inputs);
    expect(figures.debtWeight).toBe("7.14");
    expect(figures.taxShield).toBe("0.01");
  });

  it("q: WACC_CAPM uses the rounded 10.53, so 10.47 and not 10.46", () => {
    expect(figuresOf(contrasts.roundedFirst.inputs).waccCapm).toBe("10.47");
  });

  it("m: 7.345 rounds half away from zero to 7.35", () => {
    expect(figuresOf(contrasts.halfAway.inputs).waccCapm).toBe("7.35");
  });

  it("p: the DDM estimate shows as g, 5.00, and the equity claim is still capmHigher", () => {
    const figures = figuresOf(contrasts.ddmShowsGrowth.inputs);
    expect(figures.equityDdm).toBe(contrasts.ddmShowsGrowth.inputs.growth);
    expect(figures.claims.equityGap).toBe("capmHigher");
  });

  it.each(cases)("%s: the shown weights add up to 100.00", (_, { inputs }) => {
    const { debtWeight, equityWeight } = figuresOf(inputs);
    expect(shownSum(debtWeight, equityWeight)).toBe(100);
  });

  it("every claim combination has an explicit witness among the cases", () => {
    const seen = new Set(cases.map(([, { inputs }]) => claimLine(figuresOf(inputs))));
    expect([...seen].sort()).toEqual([...everyCombination].sort());
  });
});

// FAMA-56 (D1195) AC 1–2: MA-23's hand-calculated sample and contrasts a–m and o–r to the 0.01 in
// every key and its order (each title names the mistake its case catches), and an explicit
// witness for each of the nine claim combinations. Shown weights adding to 100.00 is pinned here
// by f and k's figures and checked over random inputs in cost-of-capital-properties.test.ts.
import { ma23Contrasts as contrasts, ma23CostOfCapital as ma23 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimLine, everyCombination, figuresOf } from "../support/cost-of-capital.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  thirds: "f: 33.33 / 66.67, the shown weights add up to 100.00",
  capmRounded: "g: WACC_CAPM from the rounded 10.53, not 10.525",
  allDebt: "k: E 0.01 shows 100.00 / 0.00, still adding up to 100.00",
  halfAway: "m: 7.345 rounds half away from zero to 7.35, not the banker's 7.34",
  shieldNotDifference: "o: the tax shield 0.59 is not 8.50 − 7.90 of the shown WACCs",
  ddmShowsGrowth: "p: the DDM estimate shows as g, 5.00, and is still capmHigher",
  roundedFirst: "q: WACC_CAPM 10.47 from the rounded component, not 10.46",
  exactWeight: "r: the tax shield 0.01 on the exact weight 1/14, not the shown 7.14%",
};
const cases = [["sample", ma23], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof ma23][];

describe("MA-23 weighted average cost of capital", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("every claim combination has an explicit witness among the cases", () => {
    const seen = new Set(cases.map(([, { inputs }]) => claimLine(figuresOf(inputs))));
    expect([...seen].sort()).toEqual([...everyCombination].sort());
  });
});

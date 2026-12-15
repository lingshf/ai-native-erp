// FAMA-57 (D1213) AC 1–2: MA-24's hand-calculated sample and contrasts a–m3 and p–r to the 0.01 in
// every key and its order (each title names the mistake its case catches), and an explicit
// witness for each of the six claim combinations.
import { ma24Contrasts as contrasts, ma24EconomicValueAdded as ma24 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimLine, everyCombination, figuresOf } from "../support/economic-value-added.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  profitWithoutValue: "a: a positive net profit with value lost",
  halfCents: "h: 0.005 rounds away from zero twice; ROIC 10.00 ≠ W 5.00 yet EVA is 0",
  shownRoicEqualsRate: "i: the shown ROIC equals W, yet value is lost",
  widestNegative: "j: capital × W beyond 2^53 needs BigInt",
  widestPositive: "j2: the widest EVA with ROIC beyond the display range",
  roicHalfAway: "k: ROIC −0.125 rounds to −0.13, not the banker's −0.12",
  roicWidest: "m1: ROIC 9,999.99 is the widest shown",
  roicTooHigh: "m2: ROIC 10,000.00 is null",
  roicTooLow: "m3: ROIC −10,000.00 is null",
  chargeRoundedAlone: "q: the charge 0.00005 rounds to 0.00 on its own",
  roicShowsZero: "r: ROIC shows 0.00 while NOPAT is positive",
};
const cases = [["sample", ma24], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof ma24][];

describe("MA-24 economic value added", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("every claim combination has an explicit witness among the cases", () => {
    const seen = new Set(cases.map(([, { inputs }]) => claimLine(figuresOf(inputs))));
    expect([...seen].sort()).toEqual([...everyCombination].sort());
  });
});

// FAMA-63 (D1251) AC 1–3: FA-32's hand-calculated sample and contrasts a–g, c2, e0, z±0, q1, q2
// and w1–w4 to the 0.01 in every key and its order (each title names the mistake its case
// catches), the balance identity A′ = L′ + K′ + RE′ + OCI′ on each, the three-rate rounding note
// and a fixed witness for each of the nine D990 branches.
import { calculateFxStatementTranslation } from "@erp/core/application";
import { fa32Contrasts as contrasts, fa32FxStatementTranslation as fa32 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch, figuresOf } from "../support/fx-statement-translation.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  lowerClosingRate: "a: a lower closing rate debits other comprehensive income",
  noDifference: "b: Δ of exactly 0 is none",
  netLoss: "c: a net loss is translated as a negative line",
  negativeNetAssets: "d: negative net assets still calculate",
  equalRates: "e: equal rates still give a difference",
  closingBelowAverage: "f: closing rate below average, still a gain",
  closingAboveAverage: "g: closing rate above average, still a loss",
  roundingLoss: "q1: four roundings give −0.01 where the formula gives 0",
  roundingNone: "q2: −0.01 × 0.5 rounds away from zero",
  widestGain: "w1: the widest gain",
  widestLoss: "w2: the widest loss",
  smallestRates: "w3: the smallest rates",
  widestRetained: "w4: the widest closing retained earnings",
};
const cases = [["sample", fa32], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof fa32][];
const cents = (text: string) => BigInt(text.replace(".", ""));

describe("FA-32 foreign-currency statement translation", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it.each(cases)("%s: the translated statement balances to the cent", (_, { inputs }) => {
    const f = figuresOf(inputs);
    const equity =
      cents(f.paidInCapital) +
      cents(f.closingRetainedEarnings) +
      cents(f.closingTranslationDifference);
    expect(cents(f.assets)).toBe(cents(f.liabilities) + equity);
    expect(cents(f.equity)).toBe(equity);
  });

  it("w3: 0.01 and 49.99 translate to 0.00 at 0.0001, 50.00 to 0.01", () => {
    const at = (amount: string) =>
      figuresOf({ ...contrasts.smallestRates.inputs, netProfit: amount }).netProfit;
    expect(["0.01", "49.99", "50.00"].map(at)).toEqual(["0.00", "0.00", "0.01"]);
  });

  it("a field error returns no figures", () => {
    const result = calculateFxStatementTranslation({ ...fa32.inputs, totalAssets: "" });
    expect(result).toEqual({
      status: "fieldIssues",
      issues: [{ field: "totalAssets", code: "required" }],
    });
  });

  it("the sample, a–c, c2, q2 and z± witness all nine D990 branches", () => {
    const witnesses = [
      fa32,
      contrasts.netLoss,
      contrasts.noProfitGain,
      contrasts.lowerClosingRate,
      contrasts.netLossLowerRate,
      contrasts.noProfitLoss,
      contrasts.noDifference,
      contrasts.roundingNone,
      contrasts.noProfitNone,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });
});

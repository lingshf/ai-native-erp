// FAMA-61 (D1233) AC 1–2: MA-26's hand-calculated sample and contrasts o, b1, a1, b, h0, h0′, r−,
// r+ and w1–w6 to the 0.01 in every key and its order (each title names the mistake its case
// catches), and an explicit witness for each of the three positions.
import { optimalCashBalanceClaimValues } from "@erp/core/application";
import { ma26Contrasts as contrasts, ma26OptimalCashBalance as ma26 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/optimal-cash-balance.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  optimal: "o: C0 equal to C* is optimal with Δ 0.00",
  centBelow: "b1: one cent below C* is below, though Δ is 0.00",
  centAbove: "a1: one cent above C* is above",
  below: "b: half of C* doubles the transaction cost",
  halfCent: "h0: exactly half a cent rounds C* up",
  halfCentBelow: "h0′: the value a round-down would give is below",
  justUnderHalf: "r−: under half a cent by < 2.1e-8 rounds down; total 0.01 over its parts",
  justOverHalf: "r+: just over half a cent rounds up",
  widestOptimum: "w1: the widest C*, its total 0.01 over its parts",
  widestDelta: "w2: Δ beyond 2^53 cents needs BigInt",
  smallestOptimum: "w3: the smallest C* against the largest balance",
  smallestInputs: "w4: the smallest inputs",
  widestCosts: "w5: the widest optimal column and current total",
  mostConversions: "w6: the most conversions at C*",
};
const cases = [["sample", ma26], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof ma26][];

describe("MA-26 optimal cash balance", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("every position has an explicit witness among the cases", () => {
    const seen = new Set(cases.map(([, { inputs }]) => figuresOf(inputs).claims.position));
    expect([...seen].sort()).toEqual([...optimalCashBalanceClaimValues.position].sort());
  });
});

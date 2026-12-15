// FAMA-60 (D1232) AC 1–2: MA-25's hand-calculated sample and contrasts a, b, c, v100, h, w1 and w2
// to the 0.01 in every key and its order (each title names the mistake its case catches), and an
// explicit witness for each of the three decisions.
import { creditPolicyClaimValues } from "@erp/core/application";
import { ma25Contrasts as contrasts, ma25CreditPolicy as ma25 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/credit-policy.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  equal: "a: equal profits are indifferent, the explicit witness",
  oneCentWorse: "b: one cent less profit is keep",
  freeCapital: "c: k 0 leaves no interest on either plan",
  noMargin: "v100: more sales, yet keep the current policy",
  halfCents: "h: 0.005 and 0.025 round away from zero",
  widestAdopt: "w1: S × D × v × k beyond 2^53 needs BigInt; the widest Δ",
  widestKeep: "w2: the plans swapped, the widest negative Δ",
};
const cases = [["sample", ma25], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof ma25][];

describe("MA-25 credit policy", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("every decision has an explicit witness among the cases", () => {
    const seen = new Set(cases.map(([, { inputs }]) => figuresOf(inputs).claims.decision));
    expect([...seen].sort()).toEqual([...creditPolicyClaimValues.decision].sort());
  });
});

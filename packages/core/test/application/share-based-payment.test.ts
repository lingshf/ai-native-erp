// FAMA-58 (D1217) AC 1–2: FA-29's hand-calculated sample and contrasts a–j, w1–w3 to the 0.01 in
// every key and its order (each title names the mistake its case catches), and an explicit
// witness for each of the six claim combinations.
import { fa29Contrasts as contrasts, fa29ShareBasedPayment as fa29 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimLine, everyCombination, figuresOf } from "../support/share-based-payment.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  leaversRise: "a: a revised estimate lowers year 2 below zero, in that year only",
  roundedOnCumulative: "b: rounding each year's expense would give 2,881.67 in year 2",
  halfCentAway: "e: 0.025 rounds away from zero to 0.03",
  allLeft: "i: V_n = 0 reverses everything and exercise is none",
  zeroExercisePrice: "j: a zero exercise price leaves the premium from the transfer alone",
  widestPositive: "w1: FV × Q × V beyond 2^53 needs BigInt",
  widestNegative: "w2: the widest negative expense",
  fourReversals: "w3: four reversal years with a full exercise",
};
const cases = [["sample", fa29], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof fa29][];

describe("FA-29 share-based payment", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("every claim combination has an explicit witness among the cases", () => {
    const seen = new Set(cases.map(([, { inputs }]) => claimLine(figuresOf(inputs))));
    expect([...seen].sort()).toEqual([...everyCombination].sort());
  });
});

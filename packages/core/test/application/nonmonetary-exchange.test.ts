// FAMA-62 (D1240) AC 1–3: FA-31's hand-calculated sample, contrasts a–g, r−, s−, k, k0, k2, w1–w4
// and the 18-cell grid to the 0.01 in every key and its order (each title names the mistake its
// case catches), the sample's entry preview line by line, each named case's entry total, the
// whole-set rules at their exact edges, and a fixed witness for each of the 13 D990 branches.
import {
  fa31Contrasts as contrasts,
  fa31Grid,
  fa31NonmonetaryExchange as fa31,
  fa31RuleCases as rules,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch, figuresOf, ruleCodesOf } from "../support/nonmonetary-exchange.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  bootReceived: "a: R is subtracted, and 666.67 basis points show as 6.66%",
  loss: "b: F below C debits the disposal account",
  carryingBasis: "c: the carrying basis recognises no gain or loss",
  noGainLoss: "f: F = C gives no gain-or-loss line",
  paidBelowQuarter: "r−: P/(P + F) just below 25% is cut down to 24.99%",
  receivedBelowQuarter: "s−: R/F just below 25% is cut down to 24.99%",
  alternativeMissing: "k: a negative comparison cost does not apply",
  alternativeZero: "k0: a zero comparison cost does not apply either",
  carryingSmallest: "k2: a carrying cost of 0.01 is still positive",
  widestCost: "w1: the widest cost and gain",
  widestLoss: "w2: the widest loss",
};
const named = [["sample", fa31], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, typeof fa31][];
const grid = fa31Grid.map((cell, at) => [`grid cell ${at + 1}`, cell] as const);
const cases = [...named, ...grid];

const shown = (input: Parameters<typeof figuresOf>[0]) => {
  const { entries: _, total: __, ...figures } = figuresOf(input);
  return figures;
};

describe("FA-31 non-monetary asset exchange", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(shown(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample's entry preview, line by line", () => {
    const lines = figuresOf(fa31.inputs).entries.map(({ account, side, amount }) => [
      account,
      side,
      amount,
    ]);
    expect(lines).toEqual(fa31.entries);
  });

  it.each(named)("%s: the entry's total", (_, { inputs, total }) => {
    expect(figuresOf(inputs).total).toBe(total);
  });

  it.each(Object.entries(rules))("%s: the whole-set rules, in order", (_, { inputs, codes }) => {
    expect(ruleCodesOf(inputs)).toEqual(codes);
  });

  it("the sample, b, f and c witness the four claim combinations", () => {
    const claims = [fa31, contrasts.loss, contrasts.noGainLoss, contrasts.carryingBasis].map(
      ({ inputs }) => figuresOf(inputs).claims,
    );
    expect(claims.map(({ basis, gainLoss }) => `${basis} ${gainLoss}`)).toEqual([
      "fairValue gain",
      "fairValue loss",
      "fairValue none",
      "carryingAmount none",
    ]);
  });

  it("the grid with case k witnesses all 13 D990 branches", () => {
    const seen = new Set(
      [...fa31Grid, contrasts.alternativeMissing].map((c) => branchOf(c.inputs)),
    );
    expect([...seen].sort()).toEqual([...everyBranch].sort());
  });
});

// FAMA-59 (D1225) AC 1–2: FA-30's hand-calculated sample, contrasts a–i, w1, w2 and the 18-cell
// grid to the 0.01 in every key and its order (each title names the mistake its case catches),
// the sample's two entry previews line by line, every entry balanced, and an explicit witness for
// each of the 18 claim combinations.
import {
  fa30Contrasts as contrasts,
  fa30DebtRestructuring as fa30,
  fa30Grid,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimLine, everyCombination, figuresOf } from "../support/debt-restructuring.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Partial<Record<Name, string>> = {
  equity: "a: the debtor's gain is B − N × S, not B − F",
  creditorGain: "b: the creditor compares F with B − A, not with B",
  creditorNone: "c: F = B − A gives no investment income",
  debtorLoss: "e: K above the debt is a loss, not a gain",
  equityLoss: "f: N × S above the debt debits investment income",
  noFees: "h: the fees enter the cost, not the investment income",
  widestEquity: "w1: N × S beyond 2^53 needs BigInt",
  widestAsset: "w2: the widest asset figures",
};
const named = [["sample", fa30], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name] ?? name, example] as const,
) as [string, (typeof contrasts)["equity"]][];
const grid = fa30Grid.map((cell, at) => [`grid cell ${at + 1}`, cell] as const);
const cases = [...named, ...grid];

const withoutEntries = (input: Parameters<typeof figuresOf>[0]) => {
  const { entries: _, ...figures } = figuresOf(input);
  return figures;
};
const cents = (amount: string) => BigInt(amount.replace(".", ""));

describe("FA-30 debt restructuring", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(withoutEntries(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample's two entry previews, line by line", () => {
    const { entries } = figuresOf(fa30.inputs);
    const lines = (side: typeof entries.creditor) =>
      side.map(({ account, side, amount }) => [account, side, amount]);
    expect({ creditor: lines(entries.creditor), debtor: lines(entries.debtor) }).toEqual(
      fa30.entries,
    );
  });

  it.each(cases)("%s: each entry's debits equal its credits", (_, { inputs }) => {
    const { entries } = figuresOf(inputs);
    for (const lines of [entries.creditor, entries.debtor]) {
      const sum = (side: string) =>
        lines.filter((line) => line.side === side).reduce((acc, l) => acc + cents(l.amount), 0n);
      expect(sum("debit")).toBe(sum("credit"));
    }
  });

  it("the grid alone witnesses all 18 claim combinations", () => {
    const seen = new Set(fa30Grid.map(({ inputs }) => claimLine(figuresOf(inputs))));
    expect([...seen].sort()).toEqual([...everyCombination].sort());
  });
});

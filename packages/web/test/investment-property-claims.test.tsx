// FAMA-54 (D1183 AC 6, S63 rules 27, 31): every contrast typed into the page shows exactly the
// claim wording of its own `result.claims` — the shared text, never another value's — beside its
// own figures, and the fixed ASBE 3 note on changing models. Only a fall in fair value, a negative
// difference and the notes for `fvLower` and a fall are in the accent colour.
import {
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyModeNote,
} from "@erp/core/contracts/investment-property";
import {
  fa27Contrasts,
  fa27InvestmentProperty,
  type InvestmentPropertyContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { investmentPropertyEn as en } from "../src/investment-property/investment-property-labels-en.ts";
import { investmentPropertyZh as zh } from "../src/investment-property/investment-property-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  fill,
  open,
  rowOf,
  shown,
  type Text,
  yearCount,
  yearOf,
} from "./investment-property-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, InvestmentPropertyContrast][] = [
  ["sample", fa27InvestmentProperty],
  ...Object.entries(fa27Contrasts),
];

/** The claim text a contrast's expected claims choose, as the page words it. */
function textOf({ inputs, expected }: InvestmentPropertyContrast, language: Language) {
  const result = { years: inputs.fairValues.length, totals: expected.totals, end: expected.end };
  const figures = investmentPropertyClaimFigures(result, (value) => decimalText(value, language));
  return investmentPropertyClaimText(language, expected.claims, figures);
}
const notesOf = (contrast: InvestmentPropertyContrast, language: Language) =>
  Object.values(textOf(contrast, language)).filter((note) => note !== "");

/** The notes the page should accent for these claims, in the page's order. */
function accentedOf(contrast: InvestmentPropertyContrast) {
  const text = textOf(contrast, "zh");
  const lower = contrast.expected.claims.cumulative === "fvLower";
  return [lower && text.cumulative, text.fvLoss].filter(
    (note): note is string => typeof note === "string" && note !== "",
  );
}

/** How many shown cells are negative: changes, differences, their running sum and the totals. */
function negativeCells({ changes, differences, totals }: InvestmentPropertyContrast["expected"]) {
  let cents = 0n;
  const cumulative = differences.map((difference) => {
    cents += BigInt(difference.replace(".", ""));
    return cents;
  });
  const negative = (values: readonly (string | bigint)[]) =>
    values.filter((value) => `${value}`.startsWith("-")).length;
  const totalCells = [totals.fairValueChange, totals.difference];
  return negative(changes) + negative(differences) + negative(cumulative) + negative(totalCells);
}

const accentedNotes = () =>
  [...document.querySelectorAll("p.ip-emphasis")].map((note) => note.textContent);
const accentedCells = () => document.querySelectorAll("td.ip-emphasis").length;
const zhText = (value: string) => decimalText(value, "zh");

describe("FAMA-54 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    expect(shown()).toContain(investmentPropertyModeNote("zh"));
    const { expected } = contrast;
    expect(yearCount()).toBe(contrast.inputs.fairValues.length);
    expected.depreciation.forEach((depreciation, at) => {
      const row = yearOf(at + 1);
      const changes = [expected.changes[at], expected.differences[at]] as string[];
      expect([row?.[0], row?.[3], row?.[4]]).toEqual([depreciation, ...changes].map(zhText));
    });
    const { costDepreciation, fairValueChange, difference } = expected.totals;
    expect(rowOf(zh["ip.total"])).toEqual([
      zhText(costDepreciation),
      "",
      "",
      zhText(fairValueChange),
      zhText(difference),
      "",
    ]);
    expect(accentedCells()).toBe(negativeCells(expected));
    expect(accentedNotes()).toEqual(accentedOf(contrast));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims and the ASBE 3 note in %s", async (language, t) => {
    await open("?sample=FA-27", [], t as Text);
    for (const note of notesOf(fa27InvestmentProperty, language)) expect(shown()).toContain(note);
    expect(shown()).toContain(investmentPropertyModeNote(language));
    expect(shown()).not.toContain("IAS 40");
  });

  it("6: a fall every year yet higher in total: the fall note never says the year is lower", async () => {
    await open();
    fill(fa27Contrasts.fallsYetHigher.inputs);
    expect(shown()).toContain(notesOf(fa27Contrasts.fallsYetHigher, "zh")[0]);
    expect(shown()).not.toMatch(/低于成本模式|少于成本模式/u);
  });
});

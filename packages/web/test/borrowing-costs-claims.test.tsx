// FAMA-50 (D1149, S62 rules 27, 31): every contrast typed into the page shows exactly the claim
// wording of its own `result.claims` — the shared text, never another value's — and the tables
// say "not applicable" for a borrowing that does not exist. The cap by a cent either way (2e′,
// 2e″) shows the same figures but different words; only `capped` is in the accent colour.
import { borrowingCostsClaimText } from "@erp/core/contracts/borrowing-costs";
import { type BorrowingCostsContrast, fa25BorrowingCosts, fa25Contrasts } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { borrowingCostsEn as en } from "../src/borrowing-costs/borrowing-costs-labels-en.ts";
import { borrowingCostsZh as zh } from "../src/borrowing-costs/borrowing-costs-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { figure, fill, open, shown, type Text } from "./borrowing-costs-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, BorrowingCostsContrast][] = [
  ["sample", fa25BorrowingCosts],
  ...Object.entries(fa25Contrasts),
];

/** The non-empty notes a result's claims choose, as the page words them. */
function notesOf({ expected }: BorrowingCostsContrast, language: Language) {
  const text = borrowingCostsClaimText(language, expected.claims, {
    capitalisedMonths: expected.capitalisedMonths,
    idleIncome: decimalText(expected.idleIncome, language),
  });
  return [...text.period, ...text.specific, ...text.general].filter((note) => note !== "");
}

const accented = () =>
  [...document.querySelectorAll("p.bc-emphasis")].map((note) => note.textContent);

describe("FAMA-50 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    expect(figure(zh["bc.figure.totalCapitalised"])).toBe(
      decimalText(contrast.expected.totalCapitalised, "zh"),
    );
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims in %s", async (language, t) => {
    await open("?sample=FA-25", [], t as Text);
    for (const note of notesOf(fa25BorrowingCosts, language)) expect(shown()).toContain(note);
  });

  it("3: no specific borrowing reads 'not applicable' and says nothing about it", async () => {
    await open();
    fill(fa25Contrasts.noSpecific.inputs);
    expect(figure(zh["bc.figure.specificCapitalised"])).toBe(zh["bc.notApplicable"]);
    expect(figure(zh["bc.figure.idleIncome"])).toBe(zh["bc.notApplicable"]);
    expect(shown()).not.toContain("专门借款利息");
  });

  it("4: no general borrowing reads 'not applicable' for its rate and amounts", async () => {
    await open();
    fill(fa25Contrasts.noGeneral.inputs);
    expect(figure(zh["bc.figure.rate"])).toBe(zh["bc.notApplicable"]);
    expect(figure(zh["bc.figure.generalCapitalised"])).toBe(zh["bc.notApplicable"]);
    expect(figure(zh["bc.figure.totalCapitalised"])).toBe("76,250.00");
  });

  it("2e′ and 2e″ show the same figures; only the capped one is accented", async () => {
    await open();
    fill(fa25Contrasts.aCentMore.inputs);
    const below = figure(zh["bc.figure.generalCapitalised"]);
    expect(accented()).toEqual([]);
    fill(fa25Contrasts.aCentLess.inputs);
    expect(figure(zh["bc.figure.generalCapitalised"])).toBe(below);
    expect(accented()).toEqual(notesOf(fa25Contrasts.aCentLess, "zh").slice(-1));
  });
});

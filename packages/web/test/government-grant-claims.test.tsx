// FAMA-52 (D1173 AC 6, S63 rules 27, 31): every contrast typed into the page shows exactly the
// claim wording of its own `result.claims` — the shared text, never another value's — beside its
// own figures. Only a non-zero difference, a negative gross-method net and the notes for
// `roundingOnly`, `rounding` and `full` are in the accent colour.
import {
  governmentGrantClaimText,
  governmentGrantResidual,
} from "@erp/core/contracts/government-grant";
import {
  fa26Contrasts,
  fa26GovernmentGrant,
  type GovernmentGrantContrast,
  type GovernmentGrantSampleColumns,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { governmentGrantEn as en } from "../src/government-grant/government-grant-labels-en.ts";
import { governmentGrantZh as zh } from "../src/government-grant/government-grant-labels.ts";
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
} from "./government-grant-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, GovernmentGrantContrast][] = [
  ["sample", fa26GovernmentGrant],
  ...Object.entries(fa26Contrasts),
];

/** The claim text a contrast's expected claims choose, as the page words it. */
function textOf({ inputs, expected }: GovernmentGrantContrast, language: Language) {
  return governmentGrantClaimText(language, expected.claims, {
    netBase: decimalText(expected.totals.netDepreciation, language),
    residual: decimalText(governmentGrantResidual(inputs), language),
  });
}
const notesOf = (contrast: GovernmentGrantContrast, language: Language) =>
  Object.values(textOf(contrast, language)).filter((note) => note !== "");

/** The notes the page should accent for these claims, in the page's order. */
function accentedOf(contrast: GovernmentGrantContrast) {
  const { claims } = contrast.expected;
  const text = textOf(contrast, "zh");
  return [
    claims.effect === "roundingOnly" && text.effect,
    text.grossNegative,
    claims.coverage === "full" && text.coverage,
  ].filter((note): note is string => typeof note === "string" && note !== "");
}

const accentedNotes = () =>
  [...document.querySelectorAll("p.gg-emphasis")].map((note) => note.textContent);
const accentedCells = () => document.querySelectorAll("td.gg-emphasis").length;
/** Four columns as the page shows them in Chinese. */
const columns = (row: GovernmentGrantSampleColumns) =>
  [row.grossDepreciation, row.release, row.grossNet, row.netDepreciation].map((value) =>
    decimalText(value, "zh"),
  );

describe("FAMA-52 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    const { expected } = contrast;
    expect(yearCount()).toBe(expected.years);
    expect(yearOf(1)?.slice(0, 4)).toEqual(columns(expected.firstYear));
    expect(rowOf(zh["gg.total"])?.slice(0, 4)).toEqual(columns(expected.totals));
    for (const [year, difference] of expected.differences)
      expect(yearOf(year)?.[4]).toBe(decimalText(difference, "zh"));
    expect(accentedCells()).toBe(expected.differences.length + expected.claims.negativeYears);
    expect(accentedNotes()).toEqual(accentedOf(contrast));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims in %s", async (language, t) => {
    await open("?sample=FA-26", [], t as Text);
    for (const note of notesOf(fa26GovernmentGrant, language)) expect(shown()).toContain(note);
  });

  it("12: year 2's gross-method net −0.01 is shown with a true minus in the accent colour", async () => {
    await open();
    fill(fa26Contrasts.tiny.inputs);
    const cell = [...document.querySelectorAll(".gg-table tbody tr")][1]?.querySelectorAll("td")[2];
    expect(cell?.textContent).toBe("−0.01");
    expect(cell?.classList.contains("gg-emphasis")).toBe(true);
  });
});

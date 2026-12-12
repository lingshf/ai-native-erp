// FAMA-51 (D1166, S63 rules 27, 31): every contrast typed into the page shows exactly the claim
// wording of its own `result.claims` — the shared text, never another value's — beside its own
// figures. Only a negative b or a, extrapolation and cost extremes elsewhere are accented; the
// near-zero cases (10, 17–19) show 0.0000 or 0.00 without a sign.
import { highLowClaimText } from "@erp/core/contracts/high-low";
import { type HighLowContrast, ma21Contrasts, ma21HighLow } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { highLowEn as en } from "../src/high-low/high-low-labels-en.ts";
import { highLowZh as zh } from "../src/high-low/high-low-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { figure, fill, open, shown, type Text } from "./high-low-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, HighLowContrast][] = [
  ["sample", ma21HighLow],
  ...Object.entries(ma21Contrasts),
];

/** The non-empty notes a result's claims choose, as the page words them. */
function notesOf({ expected }: HighLowContrast, language: Language) {
  const text = highLowClaimText(language, expected.claims, {
    variableRate: decimalText(expected.variableRate, language),
    fixedCost: decimalText(expected.fixedCost, language),
    lowActivity: decimalText(expected.low.activity, language),
    highActivity: decimalText(expected.high.activity, language),
  });
  return Object.values(text).filter((note) => note !== "");
}

/** The notes the page should accent for these claims. */
function accentedOf(contrast: HighLowContrast) {
  const { claims } = contrast.expected;
  const text = highLowClaimText("zh", claims, {
    variableRate: decimalText(contrast.expected.variableRate, "zh"),
    fixedCost: decimalText(contrast.expected.fixedCost, "zh"),
    lowActivity: decimalText(contrast.expected.low.activity, "zh"),
    highActivity: decimalText(contrast.expected.high.activity, "zh"),
  });
  return [
    claims.extremes === "different" && text.extremes,
    claims.variable === "negative" && text.variable,
    claims.fixed === "negative" && text.fixed,
    claims.prediction === "outsideRange" && text.prediction,
  ].filter((note): note is string => typeof note === "string" && note !== "");
}

const accented = () =>
  [...document.querySelectorAll("p.hl-emphasis")].map((note) => note.textContent);

describe("FAMA-51 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    const { expected } = contrast;
    expect(figure(zh["hl.figure.variableRate"])).toBe(decimalText(expected.variableRate, "zh"));
    expect(figure(zh["hl.figure.fixedCost"])).toBe(decimalText(expected.fixedCost, "zh"));
    expect(figure(zh["hl.figure.forecastCost"])).toBe(
      expected.forecastCost === null ? undefined : decimalText(expected.forecastCost, "zh"),
    );
    expect(accented()).toEqual(accentedOf(contrast));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims in %s", async (language, t) => {
    await open("?sample=MA-21", [], t as Text);
    for (const note of notesOf(ma21HighLow, language)) expect(shown()).toContain(note);
  });

  it.each([
    ["tinyPositiveRate", "0.0000", "0.00"],
    ["tinyNegativeRate", "0.0000", "0.01"],
    ["tinyPositiveFixed", "1.0000", "0.00"],
    ["tinyNegativeFixed", "0.0000", "0.00"],
  ] as const)("%s shows %s and %s without a sign", async (name, rate, fixed) => {
    await open();
    fill(ma21Contrasts[name].inputs);
    expect(figure(zh["hl.figure.variableRate"])).toBe(rate);
    expect(figure(zh["hl.figure.fixedCost"])).toBe(fixed);
    expect(shown()).not.toContain("−0.0");
  });

  it("14 and 15: the widest figures are shown in full with grouping and a true minus", async () => {
    await open();
    fill(ma21Contrasts.widestNegative.inputs);
    expect(figure(zh["hl.figure.fixedCost"])).toBe(
      decimalText(ma21Contrasts.widestNegative.expected.fixedCost, "zh"),
    );
    expect(figure(zh["hl.figure.fixedCost"])).toMatch(/^−\d{1,3}(,\d{3})+\.\d{2}$/);
    fill(ma21Contrasts.widestPositive.inputs);
    expect(figure(zh["hl.figure.variableRate"])).toMatch(/^−999,999,999\.9900$/);
  });
});

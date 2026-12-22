// FAMA-82 (D1321): the fair-value-measurement page — FA-40's deep link with the two markets'
// comparison and the measurement, case a, what the page discloses, the six fixed notes, the Tab
// order and input modes, "载入教学样例 FA-40" by keyboard, the label column at 390 px, theme-only
// colours, the shared calculator helpers, the English page and its keys. The field rules are in
// -fields, the claims and whole-set rules per contrast in -claims, the ✦ state table in -state
// and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  fairValueMeasurementAmountFields,
  fairValueMeasurementFields,
} from "@erp/core/contracts/fair-value-measurement";
import { fa40Contrasts, fa40FieldErrors, fa40Inputs, fa40RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fairValueMeasurementEn as en } from "../src/fair-value-measurement/fair-value-measurement-labels-en.ts";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
import {
  choosePrincipalA,
  comparison,
  comparisonOf,
  explain,
  fill,
  input,
  measurement,
  measurementOf,
  open,
  press,
  principalMeasurement,
  sampleButton,
  sampleComparison,
  sampleMeasurement,
  type Text,
  tab,
} from "./fair-value-measurement-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = fairValueMeasurementFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(
    ".fvm-inputs input, .fvm-inputs select, .fvm-inputs button",
  ),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/fair-value-measurement";
const pageCss = () =>
  source(`${pageDir}/fair-value-measurement.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

/** The six fixed notes (口径), in the labels' (the spec's) order. */
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("fvm.scope.")) as (keyof Text)[];

describe("FAMA-82 fair-value-measurement page", () => {
  it("opens FA-40 from ?sample=FA-40: both markets and market B's 23.00, then drops the sample", async () => {
    await open("?sample=FA-40");
    for (const name of fields) expect(input(name).value).toBe(fa40Inputs[name]);
    expect(comparison()).toEqual(sampleComparison);
    expect(measurement()).toEqual(sampleMeasurement);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/fair-value-measurement"));
  });

  it("starts with no principal market and every amount empty", async () => {
    await open();
    expect(input("principalMarket").value).toBe("none");
    const options = [...input("principalMarket").querySelectorAll("option")];
    expect(options.map((option) => [option.value, option.textContent])).toEqual([
      ["none", "没有主要市场"],
      ["A", "市场 A"],
      ["B", "市场 B"],
    ]);
    for (const name of fairValueMeasurementAmountFields) expect(input(name).value).toBe("");
  });

  it("case a: market A as principal measures at A's 24.00 although B nets more", async () => {
    await open("?sample=FA-40");
    choosePrincipalA();
    expect(comparison()).toEqual(sampleComparison);
    expect(measurement()).toEqual(principalMeasurement);
  });

  it("groups the amounts by market under 市场 A and 市场 B", async () => {
    await open();
    const groups = [...document.querySelectorAll(".fvm-inputs fieldset")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "市场 A",
      "市场 B",
    ]);
    expect(groups[0]?.contains(input("transportCostA"))).toBe(true);
    expect(groups[1]?.contains(input("priceB"))).toBe(true);
  });

  it("says the six scope notes last, after the claim", async () => {
    await open("?sample=FA-40");
    const result = [...(document.querySelector(".fvm-results-body")?.children ?? [])];
    const last = result.at(-1);
    const notes = [...(last?.querySelectorAll("li") ?? [])].map((li) => li.textContent);
    expect(notes).toHaveLength(6);
    expect(notes).toEqual(noteKeys.map((key) => zh[key]));
    const claim = result.findIndex((element) => element.classList.contains("fvm-claim"));
    expect(claim).toBe(result.length - 2);
  });

  it.each([
    ["w1", fa40Contrasts.w1, "A", "mostAdvantageous", "999,999,999.99"],
    ["w2", fa40Contrasts.w2, "B", "principal", "999,999,999.98"],
  ] as const)(
    "%s shows the widest figures, 14 characters each",
    async (_w, w, market, basis, fv) => {
      await open();
      fill(w.inputs);
      expect(comparison()[3]?.[1]).toBe("999,999,999.99");
      expect(measurement()).toEqual(measurementOf(market, basis, fv));
    },
  );
});

describe("FAMA-82 fair-value-measurement inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-40", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.fairValueMeasurement;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["fvm.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["fvm.privacy"])).toBeTruthy();
  });

  it("every value keeps the same seven fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-40");
    const numberErrors = fa40FieldErrors.filter(
      ({ issues }) => !issues.some((issue) => issue.startsWith("principalMarket ")),
    );
    const values = [fa40Contrasts.w1, fa40Contrasts.w2, ...numberErrors, ...fa40RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(8);
    }
  });

  it("Tab goes principal market, PA, TA, CA, PB, TB, CB, then 载入 FA-40, then ✦", async () => {
    await open();
    input("principalMarket").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(fields).toEqual([
      "principalMarket",
      "priceA",
      "transactionCostA",
      "transportCostA",
      "priceB",
      "transactionCostB",
      "transportCostB",
    ]);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(fairValueMeasurementAmountFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("Enter on 载入 FA-40 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("transactionCostB").value).toBe(fa40Inputs.transactionCostB);
    expect(comparison()).toEqual(sampleComparison);
  });
});

describe("FAMA-82 fair-value-measurement layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps amounts on one line", () => {
    const css = source(`${pageDir}/fair-value-measurement.css`);
    expect(css).toMatch(/\.fvm-table th,\s*\.fvm-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.fvm-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])(?:color|background)\s*:([^;]+);/gu)];
    expect(colours.length).toBeGreaterThan(0);
    for (const [, value] of colours) expect(value).toMatch(/^\s*var\(--color-[a-z-]+\)\s*$/u);
    for (const [, variable] of css.matchAll(/var\((--[a-z0-9-]+)\)/gu))
      expect(tokens, variable).toContain(`${variable}:`);
  });

  it("takes the reason and the deep link only from the shared calculator page and calculates once (rule 30)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("fairValueMeasurementClaims(");
      return [...text.matchAll(/calculateFairValueMeasurement\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-40", [], en);
    expect(screen.getByRole("heading", { name: en["fvm.results"], level: 3 })).toBeTruthy();
    expect(comparison(en)).toEqual(
      comparisonOf(
        sampleComparison.map(([, a, b]) => [a ?? "", b ?? ""] as const),
        en,
      ),
    );
    expect(measurement(en)).toEqual([
      ["Market used", "Market B"],
      ["Basis", "Most advantageous market"],
      ["Fair value", "23.00"],
    ]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the fair value measurement");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-40");
    expect(screen.getByText(en["fvm.privacy"])).toBeTruthy();
  });

  it("names the same fvm.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("fvm."))).toBe(true);
  });
});

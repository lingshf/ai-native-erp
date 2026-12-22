// FAMA-81 (D1319): the short-term-financing page — MA-37's deep link with the financing-cost
// table, the two scope notes before the inputs, what the page discloses, the Tab order and input
// modes, "载入教学样例 MA-37" by keyboard, the label column at 390 px, theme-only colours, the
// shared calculator helpers, the English page and its keys. The field rules are in -fields, the
// claims and the whole-set rule in -claims, the ✦ state table in -state and the async events in
// -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type ShortTermFinancingField,
  shortTermFinancingFields,
} from "@erp/core/contracts/short-term-financing";
import { ma37Contrasts, ma37FieldErrors, ma37Inputs, ma37RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { shortTermFinancingEn as en } from "../src/short-term-financing/short-term-financing-labels-en.ts";
import { shortTermFinancingZh as zh } from "../src/short-term-financing/short-term-financing-labels.ts";
import {
  comparison,
  explain,
  fill,
  input,
  open,
  press,
  rowsOf,
  sampleButton,
  sampleComparison,
  sampleValues,
  type Text,
  tab,
} from "./short-term-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = shortTermFinancingFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".stf-inputs input, .stf-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/short-term-financing";
const pageCss = () =>
  source(`${pageDir}/short-term-financing.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

describe("FAMA-81 short-term-financing page", () => {
  it("opens MA-37 from ?sample=MA-37: the three rows, then drops the sample from the address", async () => {
    await open("?sample=MA-37");
    for (const name of fields) expect(input(name).value).toBe(ma37Inputs[name]);
    expect(comparison()).toEqual(sampleComparison);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/short-term-financing"));
  });

  it("shows the one financing-cost table with three rows", async () => {
    await open("?sample=MA-37");
    const tables = [...document.querySelectorAll(".stf-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([["筹资成本比较", 3]]);
    expect(sampleValues).toEqual(["36.73", "80.00", "15.00"]);
  });

  it("says the two scope notes before the inputs and the five simplifications last, after the claims", async () => {
    await open("?sample=MA-37");
    expect(listed(".stf-assumptions li")).toEqual([zh["stf.assume.scope"], zh["stf.assume.units"]]);
    const result = [...(document.querySelector(".stf-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["stf.simplified"]);
    expect(listed(".stf-simplified li")).toHaveLength(5);
    const sentences = result.filter((element) => element.classList.contains("stf-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["stf.noJournal"]);
  });
});

describe("FAMA-81 short-term-financing inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-37", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.shortTermFinancing;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["stf.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["stf.privacy"])).toBeTruthy();
  });

  it("every value keeps the same five fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-37");
    const values = [ma37Contrasts.w1, ma37Contrasts.w2, ...ma37FieldErrors, ...ma37RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(6);
    }
  });

  it("Tab goes d, D, N, r, k, then 载入 MA-37, then ✦", async () => {
    await open();
    input("discountRate").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  const keyboards: readonly (readonly [ShortTermFinancingField, string])[] = [
    ["discountRate", "decimal"],
    ["discountDays", "numeric"],
    ["creditDays", "numeric"],
    ["loanRate", "decimal"],
    ["compensatingBalance", "decimal"],
  ];
  it.each(keyboards)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 MA-37 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("compensatingBalance").value).toBe(ma37Inputs.compensatingBalance);
    expect(comparison()).toEqual(sampleComparison);
  });
});

describe("FAMA-81 short-term-financing layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/short-term-financing.css`);
    expect(css).toMatch(/\.stf-table th,\s*\.stf-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.stf-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])color\s*:([^;]+);/gu)];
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
      expect(text, file).not.toContain("shortTermFinancingClaims(");
      return [...text.matchAll(/calculateShortTermFinancing\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-37", [], en);
    expect(screen.getByRole("heading", { name: en["stf.results"], level: 3 })).toBeTruthy();
    expect(comparison(en)).toEqual(rowsOf(en, sampleValues));
    expect(explain(en).getAttribute("aria-label")).toBe(
      "Interpret the short-term financing choice",
    );
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-37");
    expect(screen.getByText(en["stf.privacy"])).toBeTruthy();
  });

  it("names the same stf.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("stf."))).toBe(true);
  });
});

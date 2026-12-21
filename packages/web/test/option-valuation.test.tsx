// FAMA-78 (D1312): the option-valuation page — MA-35's deep link with the three result tables, the
// two scope notes before the inputs, what the page discloses, the Tab order and input modes,
// "载入教学样例 MA-35" by keyboard, the label column at 390 px, theme-only colours, the shared
// calculator helpers, the English page and its keys. The field rules are in -fields, the claims
// and the whole-set rule in -claims, the ✦ state table in -state and the async events in -races
// and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { optionValuationFields } from "@erp/core/contracts/option-valuation";
import { ma35Contrasts, ma35FieldErrors, ma35Inputs, ma35RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { optionValuationEn as en } from "../src/option-valuation/option-valuation-labels-en.ts";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import {
  explain,
  fill,
  input,
  open,
  press,
  rowsOf,
  sampleButton,
  sampleValuation,
  sampleValues,
  type Text,
  tab,
  valuation,
} from "./option-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = optionValuationFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".ov-inputs input, .ov-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/option-valuation";
const pageCss = () => source(`${pageDir}/option-valuation.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

describe("FAMA-78 option-valuation page", () => {
  it("opens MA-35 from ?sample=MA-35: the eleven rows, then drops the sample from the address", async () => {
    await open("?sample=MA-35");
    for (const name of fields) expect(input(name).value).toBe(ma35Inputs[name]);
    expect(valuation()).toEqual(sampleValuation);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/option-valuation"));
  });

  it("shows the three tables with four, three and four rows", async () => {
    await open("?sample=MA-35");
    const tables = [...document.querySelectorAll(".ov-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["到期股价与期权价值", 4],
      ["复制组合", 3],
      ["风险中性与看跌期权", 4],
    ]);
    expect(zh["ov.row.callValue"]).toBe("看涨期权价值（套期保值比率 × 现价 − 借款）");
  });

  it("says the two scope notes before the inputs and the six simplifications last, after the claims", async () => {
    await open("?sample=MA-35");
    expect(listed(".ov-assumptions li")).toEqual([zh["ov.assume.scope"], zh["ov.assume.moves"]]);
    const result = [...(document.querySelector(".ov-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["ov.simplified"]);
    expect(listed(".ov-simplified li")).toHaveLength(6);
    const sentences = result.filter((element) => element.classList.contains("ov-claim"));
    expect(sentences).toHaveLength(3);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["ov.noJournal"]);
  });
});

describe("FAMA-78 option-valuation inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-35", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.optionValuation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ov.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ov.privacy"])).toBeTruthy();
  });

  it("every value keeps the same five fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-35");
    const values = [ma35Contrasts.w1, ma35Contrasts.w2, ...ma35FieldErrors, ...ma35RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(6);
    }
  });

  it("Tab goes S0, u, d, K, r, then 载入 MA-35, then ✦", async () => {
    await open();
    input("stockPrice").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(fields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("Enter on 载入 MA-35 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("riskFreeRate").value).toBe(ma35Inputs.riskFreeRate);
    expect(valuation()).toEqual(sampleValuation);
  });
});

describe("FAMA-78 option-valuation layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/option-valuation.css`);
    expect(css).toMatch(/\.ov-table th,\s*\.ov-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.ov-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
      expect(text, file).not.toContain("optionValuationClaims(");
      return [...text.matchAll(/calculateOptionValuation\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-35", [], en);
    expect(screen.getByRole("heading", { name: en["ov.results"], level: 3 })).toBeTruthy();
    expect(valuation(en)).toEqual(rowsOf(en, sampleValues));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the option valuation");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-35");
    expect(screen.getByText(en["ov.privacy"])).toBeTruthy();
  });

  it("names the same ov.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("ov."))).toBe(true);
  });
});

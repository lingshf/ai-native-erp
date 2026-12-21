// FAMA-80 (D1316): the sustainable-growth page — MA-36's deep link with the growth-capacity table,
// the two scope notes before the inputs, what the page discloses, the Tab order and input modes,
// "载入教学样例 MA-36" by keyboard, the label column at 390 px, theme-only colours, the shared
// calculator helpers, the English page and its keys. The field rules are in -fields, the claims
// and the whole-set rule in -claims, the ✦ state table in -state and the async events in -races
// and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sustainableGrowthFields } from "@erp/core/contracts/sustainable-growth";
import { ma36Contrasts, ma36FieldErrors, ma36Inputs, ma36RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { sustainableGrowthEn as en } from "../src/sustainable-growth/sustainable-growth-labels-en.ts";
import { sustainableGrowthZh as zh } from "../src/sustainable-growth/sustainable-growth-labels.ts";
import {
  explain,
  fill,
  growth,
  input,
  open,
  press,
  rowsOf,
  sampleButton,
  sampleGrowth,
  sampleValues,
  type Text,
  tab,
} from "./sustainable-growth-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = sustainableGrowthFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".sg-inputs input, .sg-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/sustainable-growth";
const pageCss = () => source(`${pageDir}/sustainable-growth.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

describe("FAMA-80 sustainable-growth page", () => {
  it("opens MA-36 from ?sample=MA-36: the three rows, then drops the sample from the address", async () => {
    await open("?sample=MA-36");
    for (const name of fields) expect(input(name).value).toBe(ma36Inputs[name]);
    expect(growth()).toEqual(sampleGrowth);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/sustainable-growth"));
  });

  it("shows the one growth-capacity table with three rows", async () => {
    await open("?sample=MA-36");
    const tables = [...document.querySelectorAll(".sg-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([["增长能力", 3]]);
    expect(zh["sg.row.requiredRetention"]).toBe("所需利润留存率（%）");
  });

  it("says the two scope notes before the inputs and the five simplifications last, after the claims", async () => {
    await open("?sample=MA-36");
    expect(listed(".sg-assumptions li")).toEqual([zh["sg.assume.scope"], zh["sg.assume.units"]]);
    const result = [...(document.querySelector(".sg-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["sg.simplified"]);
    expect(listed(".sg-simplified li")).toHaveLength(5);
    const sentences = result.filter((element) => element.classList.contains("sg-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["sg.noJournal"]);
  });
});

describe("FAMA-80 sustainable-growth inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-36", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.sustainableGrowth;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["sg.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["sg.privacy"])).toBeTruthy();
  });

  it("every value keeps the same five fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-36");
    const values = [ma36Contrasts.w1, ma36Contrasts.w2, ...ma36FieldErrors, ...ma36RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(6);
    }
  });

  it("Tab goes PM, AT, EM, b, gp, then 载入 MA-36, then ✦", async () => {
    await open();
    input("profitMargin").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(fields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("Enter on 载入 MA-36 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("plannedGrowth").value).toBe(ma36Inputs.plannedGrowth);
    expect(growth()).toEqual(sampleGrowth);
  });
});

describe("FAMA-80 sustainable-growth layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/sustainable-growth.css`);
    expect(css).toMatch(/\.sg-table th,\s*\.sg-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.sg-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
      expect(text, file).not.toContain("sustainableGrowthClaims(");
      return [...text.matchAll(/calculateSustainableGrowth\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-36", [], en);
    expect(screen.getByRole("heading", { name: en["sg.results"], level: 3 })).toBeTruthy();
    expect(growth(en)).toEqual(rowsOf(en, sampleValues));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the sustainable growth rate");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-36");
    expect(screen.getByText(en["sg.privacy"])).toBeTruthy();
  });

  it("names the same sg.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("sg."))).toBe(true);
  });
});

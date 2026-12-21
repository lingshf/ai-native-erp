// FAMA-71 (D1285): the bond-valuation page — MA-30's deep link with the valuation table, what the
// page discloses, the Tab order and input modes, "载入教学样例 MA-30" by keyboard, the label
// column at 390 px, theme-only colours, the English page and its keys. The field rules are in
// -fields, the claims in -claims, the ✦ state table in -state and the async events in -races and
// -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { bondValuationFields } from "@erp/core/contracts/bond-valuation";
import { ma30Contrasts, ma30FieldErrors, ma30Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { bondValuationEn as en } from "../src/bond-valuation/bond-valuation-labels-en.ts";
import { bondValuationZh as zh } from "../src/bond-valuation/bond-valuation-labels.ts";
import {
  explain,
  fill,
  input,
  open,
  press,
  rowsOf,
  sampleButton,
  sampleValuation,
  type Text,
  tab,
  valuation,
} from "./bond-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = bondValuationFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".bv-inputs input, .bv-inputs button"),
];
const emphasised = () =>
  [...document.querySelectorAll(".bv-table td.bv-emphasis")].map((cell) => cell.textContent);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageCss = () =>
  source("../src/bond-valuation/bond-valuation.css").replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-71 bond-valuation page", () => {
  it("opens MA-30 from ?sample=MA-30: the six rows, then drops the sample from the address", async () => {
    await open("?sample=MA-30");
    for (const name of fields) expect(input(name).value).toBe(ma30Inputs[name]);
    expect(valuation()).toEqual(sampleValuation);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/bond-valuation"));
  });

  it("groups M, c, r, n and P under the bond's terms and market", async () => {
    await open();
    const groups = [...document.querySelectorAll(".bv-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([[zh["bv.group.terms"], fields.map((field) => `bv-${field}`)]]);
  });

  it("notes the sign in the table head and emphasises only a negative D, with its minus sign", async () => {
    await open("?sample=MA-30");
    const note = document.querySelector(".bv-table thead .bv-sign-note");
    expect(note?.textContent).toBe(zh["bv.signNote"]);
    expect(emphasised()).toEqual([]);
    fill(ma30Contrasts.abovePar.inputs);
    expect(emphasised()).toEqual(["−275.82"]);
    fill(ma30Contrasts.w2.inputs);
    expect(emphasised()).toEqual(["−999,999,999.99"]);
  });

  it("says three notes before the inputs and the exact-discounting note last, after the claims", async () => {
    await open("?sample=MA-30");
    const notes = [...document.querySelectorAll(".bv-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["bv.assume.scope"], zh["bv.assume.value"], zh["bv.assume.excluded"]]);
    const result = [...(document.querySelector(".bv-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["bv.exact"]);
    const sentences = result.filter((element) => element.classList.contains("bv-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-30", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.bondValuation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["bv.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["bv.privacy"])).toBeTruthy();
  });

  it("every value keeps the same five fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-30");
    const values = [ma30Contrasts.abovePar, ma30Contrasts.w1, ma30Contrasts.w2, ...ma30FieldErrors];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(6);
    }
  });

  it("Tab goes M, c, r, n, P, then 载入 MA-30, then ✦", async () => {
    await open();
    input("faceValue").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it("the term takes the numeric keyboard; amounts and rates the decimal one", async () => {
    await open();
    for (const name of fields)
      expect(input(name).getAttribute("inputmode"), name).toBe(
        name === "years" ? "numeric" : "decimal",
      );
  });

  it("Enter on 载入 MA-30 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("faceValue").value).toBe(ma30Inputs.faceValue);
    expect(valuation()).toEqual(sampleValuation);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = source("../src/bond-valuation/bond-valuation.css");
    expect(css).toMatch(/\.bv-table th,\s*\.bv-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.bv-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  // Backlog 31: the table's heading and label no longer repeat the page name.
  it.each([zh, en])("names the page once among the headings and the table 估值明细", async (t) => {
    await open("?sample=MA-30", [], t as Text);
    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(headings.filter((text) => text?.includes(t["bv.title"]))).toHaveLength(1);
    expect(screen.getByRole("heading", { name: t["bv.valuationTable"], level: 4 })).toBeTruthy();
    expect(screen.getByRole("table", { name: t["bv.valuationTable"] })).toBeTruthy();
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-30", [], en);
    expect(screen.getByRole("heading", { name: en["bv.results"], level: 3 })).toBeTruthy();
    expect(valuation(en)[0]).toEqual(rowsOf(en, ["80.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["bv.privacy"])).toBeTruthy();
  });

  it("names the same bv.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("bv."))).toBe(true);
  });
});

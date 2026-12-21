// FAMA-72 (D1290): the stock-valuation page — MA-31's deep link with the valuation table, what the
// page discloses, the Tab order and input modes, "载入教学样例 MA-31" by keyboard, the label column
// at 390 px, theme-only colours, the English page and its keys. The field rules are in -fields,
// the claims and the whole-set rule in -claims, the ✦ state table in -state and the async events
// in -races and -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { stockValuationFields } from "@erp/core/contracts/stock-valuation";
import { ma31Contrasts, ma31FieldErrors, ma31Inputs, ma31RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { stockValuationEn as en } from "../src/stock-valuation/stock-valuation-labels-en.ts";
import { stockValuationZh as zh } from "../src/stock-valuation/stock-valuation-labels.ts";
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
} from "./stock-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = stockValuationFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".sv-inputs input, .sv-inputs button"),
];
const emphasised = () =>
  [...document.querySelectorAll(".sv-table td.sv-emphasis")].map((cell) => cell.textContent);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageCss = () =>
  source("../src/stock-valuation/stock-valuation.css").replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-72 stock-valuation page", () => {
  it("opens MA-31 from ?sample=MA-31: the four rows, then drops the sample from the address", async () => {
    await open("?sample=MA-31");
    for (const name of fields) expect(input(name).value).toBe(ma31Inputs[name]);
    expect(valuation()).toEqual(sampleValuation);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/stock-valuation"));
  });

  it("groups D0, g, rs and P under dividends and market", async () => {
    await open();
    const groups = [...document.querySelectorAll(".sv-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([[zh["sv.group.market"], fields.map((field) => `sv-${field}`)]]);
  });

  it("notes the sign in the table head and emphasises only a negative D, with its minus sign", async () => {
    await open("?sample=MA-31");
    const note = document.querySelector(".sv-table thead .sv-sign-note");
    expect(note?.textContent).toBe(zh["sv.signNote"]);
    expect(emphasised()).toEqual([]);
    fill(ma31Contrasts.higherReturn.inputs);
    expect(emphasised()).toEqual(["−10.00"]);
    fill(ma31Contrasts.w2.inputs);
    expect(emphasised()).toEqual(["−999,999,999.98"]);
  });

  it("says four notes before the inputs and the exact-dividend note last, after the claims", async () => {
    await open("?sample=MA-31");
    const notes = [...document.querySelectorAll(".sv-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([
      zh["sv.assume.scope"],
      zh["sv.assume.value"],
      zh["sv.assume.decision"],
      zh["sv.assume.excluded"],
    ]);
    const result = [...(document.querySelector(".sv-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["sv.exact"]);
    const sentences = result.filter((element) => element.classList.contains("sv-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-31", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.stockValuation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["sv.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["sv.privacy"])).toBeTruthy();
  });

  it("every value keeps the same four fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-31");
    const values = [
      ma31Contrasts.zeroGrowth,
      ma31Contrasts.w1,
      ma31Contrasts.w2,
      ...ma31FieldErrors,
      ...ma31RuleBreaks,
    ];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(5);
    }
  });

  it("Tab goes D0, g, rs, P, then 载入 MA-31, then ✦", async () => {
    await open();
    input("dividend").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it("every field takes the decimal keyboard (none may be negative, D1280 ①)", async () => {
    await open();
    for (const name of fields) expect(input(name).getAttribute("inputmode"), name).toBe("decimal");
  });

  it("Enter on 载入 MA-31 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("dividend").value).toBe(ma31Inputs.dividend);
    expect(valuation()).toEqual(sampleValuation);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = source("../src/stock-valuation/stock-valuation.css");
    expect(css).toMatch(/\.sv-table th,\s*\.sv-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.sv-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
    await open("?sample=MA-31", [], t as Text);
    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(headings.filter((text) => text?.includes(t["sv.title"]))).toHaveLength(1);
    expect(screen.getByRole("heading", { name: t["sv.valuationTable"], level: 4 })).toBeTruthy();
    expect(screen.getByRole("table", { name: t["sv.valuationTable"] })).toBeTruthy();
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-31", [], en);
    expect(screen.getByRole("heading", { name: en["sv.results"], level: 3 })).toBeTruthy();
    expect(valuation(en)[0]).toEqual(rowsOf(en, ["2.10"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["sv.privacy"])).toBeTruthy();
  });

  it("names the same sv.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("sv."))).toBe(true);
  });
});

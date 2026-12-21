// FAMA-73 (D1299): the enterprise-valuation page — MA-32's deep link with the valuation table,
// what the page discloses, the Tab order and input modes, "载入教学样例 MA-32" by keyboard, the
// label column at 390 px, theme-only colours, the shared calculator helpers, the English page and
// its keys. The field rules are in -fields, the claims and the whole-set rule in -claims, the ✦
// state table in -state and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type EnterpriseValuationField,
  enterpriseValuationFields,
} from "@erp/core/contracts/enterprise-valuation";
import { ma32Contrasts, ma32FieldErrors, ma32Inputs, ma32RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { enterpriseValuationEn as en } from "../src/enterprise-valuation/enterprise-valuation-labels-en.ts";
import { enterpriseValuationZh as zh } from "../src/enterprise-valuation/enterprise-valuation-labels.ts";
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
} from "./enterprise-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = enterpriseValuationFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".ev-inputs input, .ev-inputs button"),
];
const emphasised = () =>
  [...document.querySelectorAll(".ev-table td.ev-emphasis")].map((cell) => cell.textContent);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/enterprise-valuation";
const pageCss = () =>
  source(`${pageDir}/enterprise-valuation.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

/** The keyboard each field takes: the three signed fields take text (D1280 ①). */
const inputModes: [EnterpriseValuationField, string][] = [
  ["fcf1", "text"],
  ["fcf2", "text"],
  ["fcf3", "decimal"],
  ["wacc", "decimal"],
  ["growthRate", "decimal"],
  ["netDebt", "text"],
];

describe("FAMA-73 enterprise-valuation page", () => {
  it("opens MA-32 from ?sample=MA-32: the nine rows, then drops the sample from the address", async () => {
    await open("?sample=MA-32");
    for (const name of fields) expect(input(name).value).toBe(ma32Inputs[name]);
    expect(valuation()).toEqual(sampleValuation);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/enterprise-valuation"));
  });

  it("groups F1, F2, F3 under the forecast and w, g, ND under discounting and debt", async () => {
    await open();
    const groups = [...document.querySelectorAll(".ev-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([
      [zh["ev.group.forecast"], ["ev-fcf1", "ev-fcf2", "ev-fcf3"]],
      [zh["ev.group.discount"], ["ev-wacc", "ev-growthRate", "ev-netDebt"]],
    ]);
  });

  it("notes the sign in the table head and emphasises only negative amounts, with their minus sign", async () => {
    await open("?sample=MA-32");
    const note = document.querySelector(".ev-table thead .ev-sign-note");
    expect(note?.textContent).toBe(zh["ev.signNote"]);
    expect(emphasised()).toEqual([]);
    fill(ma32Contrasts.highWacc.inputs);
    expect(emphasised()).toEqual(["−546.35"]);
    fill(ma32Contrasts.netAssets.inputs);
    expect(emphasised()).toEqual(["−500.00"]);
    fill(ma32Contrasts.negativeYear.inputs);
    expect(emphasised()).toEqual(["−454.55"]);
    fill(ma32Contrasts.w2.inputs);
    expect(emphasised()).toEqual([
      "−999,900.00",
      "−999,800.02",
      "−1,999,700.01",
      "−1,999,600.04",
      "−1,001,999,600.03",
    ]);
  });

  it("says four notes before the inputs and the exact-terminal-value note last, after the claims", async () => {
    await open("?sample=MA-32");
    const notes = [...document.querySelectorAll(".ev-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([
      zh["ev.assume.scope"],
      zh["ev.assume.entity"],
      zh["ev.assume.equity"],
      zh["ev.assume.excluded"],
    ]);
    const result = [...(document.querySelector(".ev-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["ev.exact"]);
    expect(last?.textContent).toBe("终值现值按精确终值计算；用表中已舍入的终值重算可能有出入。");
    const sentences = result.filter((element) => element.classList.contains("ev-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });
});

describe("FAMA-73 enterprise-valuation inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-32", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.enterpriseValuation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ev.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ev.privacy"])).toBeTruthy();
  });

  it("every value keeps the same six fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-32");
    const values = [
      ma32Contrasts.highWacc,
      ma32Contrasts.w1,
      ma32Contrasts.w2,
      ...ma32FieldErrors,
      ...ma32RuleBreaks,
    ];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(7);
    }
  });

  it("Tab goes F1, F2, F3, w, g, ND, then 载入 MA-32, then ✦", async () => {
    await open();
    input("fcf1").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(inputModes)("%s takes the %s keyboard (D1280 ①)", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 MA-32 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("netDebt").value).toBe(ma32Inputs.netDebt);
    expect(valuation()).toEqual(sampleValuation);
  });
});

describe("FAMA-73 enterprise-valuation layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = source(`${pageDir}/enterprise-valuation.css`);
    expect(css).toMatch(/\.ev-table th,\s*\.ev-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.ev-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  it("takes the reason and the deep link only from the shared calculator page (代码可读性)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
    }
  });

  // Backlog 31: the table's heading and label no longer repeat the page name.
  it.each([zh, en])("names the page once among the headings and the table 估值明细", async (t) => {
    await open("?sample=MA-32", [], t as Text);
    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(headings.filter((text) => text?.includes(t["ev.title"]))).toHaveLength(1);
    expect(screen.getByRole("heading", { name: t["ev.valuationTable"], level: 4 })).toBeTruthy();
    expect(screen.getByRole("table", { name: t["ev.valuationTable"] })).toBeTruthy();
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-32", [], en);
    expect(screen.getByRole("heading", { name: en["ev.results"], level: 3 })).toBeTruthy();
    expect(valuation(en)).toEqual(
      rowsOf(
        en,
        sampleValuation.map(([, value]) => value ?? ""),
      ),
    );
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the enterprise valuation");
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["ev.privacy"])).toBeTruthy();
  });

  it("names the same ev.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("ev."))).toBe(true);
  });
});

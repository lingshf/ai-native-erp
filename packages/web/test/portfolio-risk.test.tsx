// FAMA-83 (D1322): the portfolio-risk page — MA-38's deep link with the return and standard
// deviation table, the two scope notes before the inputs, what the page discloses, the Tab order
// and input modes, "载入教学样例 MA-38" by keyboard, the label column at 390 px, theme-only
// colours, the shared calculator helpers, the English page and its keys. The field rules are in
// -fields, the claims in -claims and -claim-list, the ✦ state table in -state and -state-paths
// and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type PortfolioRiskField, portfolioRiskFields } from "@erp/core/contracts/portfolio-risk";
import { ma38Contrasts, ma38FieldErrors, ma38Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { portfolioRiskEn as en } from "../src/portfolio-risk/portfolio-risk-labels-en.ts";
import { portfolioRiskZh as zh } from "../src/portfolio-risk/portfolio-risk-labels.ts";
import {
  explain,
  fill,
  input,
  open,
  press,
  rowsOf,
  sampleButton,
  sampleTable,
  sampleValues,
  type Text,
  tab,
  table,
} from "./portfolio-risk-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = portfolioRiskFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".ptf-inputs input, .ptf-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/portfolio-risk";
const pageCss = () => source(`${pageDir}/portfolio-risk.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

describe("FAMA-83 portfolio-risk page", () => {
  it("opens MA-38 from ?sample=MA-38: the four rows, then drops the sample from the address", async () => {
    await open("?sample=MA-38");
    for (const name of fields) expect(input(name).value).toBe(ma38Inputs[name]);
    expect(table()).toEqual(sampleTable);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/portfolio-risk"));
  });

  it("shows the one return and standard deviation table with four rows", async () => {
    await open("?sample=MA-38");
    const tables = [...document.querySelectorAll(".ptf-table")].map((element) => [
      element.getAttribute("aria-label"),
      element.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([["组合的报酬与标准差", 4]]);
    expect(sampleValues).toEqual(["50.00", "14.00", "12.65", "16.00"]);
    expect(table()).toEqual([
      ["投资于 B 的比例（%）", "50.00"],
      ["组合预期报酬率（%）", "14.00"],
      ["组合标准差（%）", "12.65"],
      ["加权平均标准差（%）", "16.00"],
    ]);
  });

  it("says the two scope notes before the inputs and the five simplifications last, after the claims", async () => {
    await open("?sample=MA-38");
    expect(listed(".ptf-assumptions li")).toEqual([zh["ptf.assume.scope"], zh["ptf.assume.units"]]);
    const result = [...(document.querySelector(".ptf-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["ptf.simplified"]);
    expect(listed(".ptf-simplified li")).toHaveLength(5);
    const sentences = result.filter((element) => element.classList.contains("ptf-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["ptf.noJournal"]);
  });
});

describe("FAMA-83 portfolio-risk inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-38", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.portfolioRisk;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ptf.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ptf.privacy"])).toBeTruthy();
  });

  it("every value keeps the same six fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-38");
    const values = [ma38Contrasts.w1, ma38Contrasts.w2, ...ma38FieldErrors];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(7);
    }
  });

  it("Tab goes RA, sA, RB, sB, w, ρ, then 载入 MA-38, then ✦", async () => {
    await open();
    input("returnA").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  const keyboards: readonly (readonly [PortfolioRiskField, string])[] = [
    ["returnA", "decimal"],
    ["stdDevA", "decimal"],
    ["returnB", "decimal"],
    ["stdDevB", "decimal"],
    ["weightA", "decimal"],
    ["correlation", "text"],
  ];
  it.each(keyboards)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 MA-38 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("correlation").value).toBe(ma38Inputs.correlation);
    expect(table()).toEqual(sampleTable);
  });
});

describe("FAMA-83 portfolio-risk layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/portfolio-risk.css`);
    expect(css).toMatch(/\.ptf-table th,\s*\.ptf-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.ptf-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
      expect(text, file).not.toContain("portfolioRiskClaims(");
      expect(text, file).not.toMatch(/\bdisabled=/u);
      return [...text.matchAll(/calculatePortfolioRisk\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-38", [], en);
    expect(screen.getByRole("heading", { name: en["ptf.results"], level: 3 })).toBeTruthy();
    expect(table(en)).toEqual(rowsOf(en, sampleValues));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret portfolio risk and return");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-38");
    expect(screen.getByText(en["ptf.privacy"])).toBeTruthy();
  });

  it("names the same ptf.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("ptf."))).toBe(true);
  });
});

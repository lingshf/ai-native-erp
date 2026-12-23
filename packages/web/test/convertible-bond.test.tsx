// FAMA-85 (D1327): the convertible-bond page — MA-39's deep link with the year table and the
// financing-cost table, the two scope notes before the inputs, what the page discloses, the Tab
// order and input modes, "载入教学样例 MA-39" by keyboard, the label column at 390 px, theme-only
// colours, the shared calculator helpers, the English page and its keys. The field rules are in
// -fields, the claims and the whole-set rule in -claims and -claim-list, the ✦ state table in
// -state and -state-paths and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type ConvertibleBondField,
  convertibleBondFields,
  convertibleBondFieldWhole,
} from "@erp/core/contracts/convertible-bond";
import {
  ma39Contrasts,
  ma39ConvertibleBond,
  ma39FieldErrors,
  ma39Inputs,
  ma39RuleBreaks,
  withMa39,
} from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { convertibleBondEn as en } from "../src/convertible-bond/convertible-bond-labels-en.ts";
import { convertibleBondZh as zh } from "../src/convertible-bond/convertible-bond-labels.ts";
import {
  explain,
  fill,
  financing,
  input,
  open,
  press,
  rowsOf,
  sampleButton,
  sampleFinancing,
  sampleValues,
  type Text,
  tab,
  yearRowsOf,
  years,
} from "./convertible-bond-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = convertibleBondFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".cvb-inputs input, .cvb-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/convertible-bond";
const pageCss = () => source(`${pageDir}/convertible-bond.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);
/** wC: the widest conversion value, 21 characters at year 10 (task "宽度"). */
const widest = withMa39({
  faceValue: "999999.99",
  issuePrice: "999999.99",
  couponRate: "0",
  conversionRatio: "10000",
  sharePrice: "999999.99",
  growthRate: "99.99",
  callYear: "10",
  callPrice: "0.01",
  straightRate: "0.01",
  taxRate: "0",
  equityCost: "99.99",
});

describe("FAMA-85 convertible-bond page", () => {
  it("opens MA-39 from ?sample=MA-39: both tables, then drops the sample from the address", async () => {
    await open("?sample=MA-39");
    for (const name of fields) expect(input(name).value).toBe(ma39Inputs[name]);
    expect(years()).toEqual(yearRowsOf(ma39ConvertibleBond.years));
    expect(financing()).toEqual(sampleFinancing);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/convertible-bond"));
  });

  it("shows the year table with nine rows and the financing-cost table with four", async () => {
    await open("?sample=MA-39");
    const tables = [...document.querySelectorAll(".cvb-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["各年末价值", 9],
      ["筹资成本", 4],
    ]);
    expect(years()[8]).toEqual(["8", "966.20", "1,402.59", "1,402.59"]);
    expect(sampleValues).toEqual(["100.00", "1,402.59", "13.14", "20.00"]);
  });

  it("says the two scope notes before the inputs and the seven simplifications last, after the claims", async () => {
    await open("?sample=MA-39");
    expect(listed(".cvb-assumptions li")).toEqual([zh["cvb.assume.scope"], zh["cvb.assume.units"]]);
    const result = [...(document.querySelector(".cvb-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["cvb.simplified"]);
    expect(listed(".cvb-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("cvb-claim"));
    expect(sentences).toHaveLength(3);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["cvb.noJournal"]);
  });

  it("keeps the widest conversion value, 21 characters, whole (wC)", async () => {
    await open();
    fill(widest);
    expect(years()).toHaveLength(11);
    expect(years()[10]?.[2]).toBe("10,234,881,049,497.60");
  });
});

describe("FAMA-85 convertible-bond inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-39", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.convertibleBond;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["cvb.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["cvb.privacy"])).toBeTruthy();
  });

  it("every value keeps the same twelve fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-39");
    const values = [
      { inputs: widest },
      ...Object.values(ma39Contrasts),
      ...ma39FieldErrors,
      ...ma39RuleBreaks,
    ];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(13);
    }
  });

  it("Tab goes F, P, c, n, R, S0, g, k, C, rd, T, ke, then 载入 MA-39, then ✦", async () => {
    await open();
    input("faceValue").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  const keyboards: readonly (readonly [ConvertibleBondField, string])[] = fields.map((name) => [
    name,
    ["term", "conversionRatio", "callYear"].includes(name) ? "numeric" : "decimal",
  ]);
  it("names three whole-number fields: term, conversion ratio and call year", () => {
    expect(fields.filter(convertibleBondFieldWhole)).toEqual([
      "term",
      "conversionRatio",
      "callYear",
    ]);
  });
  it.each(keyboards)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 MA-39 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("equityCost").value).toBe(ma39Inputs.equityCost);
    expect(financing()).toEqual(sampleFinancing);
  });
});

describe("FAMA-85 convertible-bond layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/convertible-bond.css`);
    expect(css).toMatch(/\.cvb-table th,\s*\.cvb-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.cvb-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
      expect(text, file).not.toContain("convertibleBondClaims(");
      return [...text.matchAll(/calculateConvertibleBondFinancing\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-39", [], en);
    expect(screen.getByRole("heading", { name: en["cvb.results"], level: 3 })).toBeTruthy();
    expect(years(en)).toEqual(yearRowsOf(ma39ConvertibleBond.years, "en"));
    expect(financing(en)).toEqual(rowsOf(en, sampleValues));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the convertible bond financing");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-39");
    expect(screen.getByText(en["cvb.privacy"])).toBeTruthy();
  });

  it("names the same cvb.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("cvb."))).toBe(true);
  });
});

// FAMA-79 (D1315): the business-combination page — FA-39's deep link with the cost table and the
// entry, case a's initial-cost table and four-line entry, what the page discloses, the fixed
// notes, the Tab order and input modes, "载入教学样例 FA-39" by keyboard, the label columns at
// 390 px, theme-only colours, the shared calculator helpers, the English page and its keys. The
// field rules are in -fields, the claims per contrast in -claims, the ✦ state table in -state and
// the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  businessCombinationFields,
  businessCombinationNumberFields,
} from "@erp/core/contracts/business-combination";
import { fa39Contrasts, fa39FieldErrors, fa39Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessCombinationEn as en } from "../src/business-combination/business-combination-labels-en.ts";
import { businessCombinationZh as zh } from "../src/business-combination/business-combination-labels.ts";
import {
  chooseCommon,
  commonInitial,
  cost,
  entries,
  explain,
  fill,
  initial,
  input,
  open,
  press,
  sampleButton,
  sampleCost,
  sampleEntries,
  type Text,
  tab,
} from "./business-combination-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = businessCombinationFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(
    ".bcm-inputs input, .bcm-inputs select, .bcm-inputs button",
  ),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/business-combination";
const pageCss = () =>
  source(`${pageDir}/business-combination.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

/** The seven fixed notes, in the labels' (the spec's) order, after the claims. */
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("bcm.note.")) as (keyof Text)[];

describe("FAMA-79 business-combination page", () => {
  it("opens FA-39 from ?sample=FA-39: the cost table and the entry, then drops the sample", async () => {
    await open("?sample=FA-39");
    for (const name of fields) expect(input(name).value).toBe(fa39Inputs[name]);
    expect(cost()).toEqual(sampleCost);
    expect(initial()).toEqual([]);
    expect(entries()).toEqual(sampleEntries);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/business-combination"));
  });

  it("starts not under common control with every number empty", async () => {
    await open();
    expect(input("controlType").value).toBe("nonCommon");
    const options = [...input("controlType").querySelectorAll("option")];
    expect(options.map((option) => [option.value, option.textContent])).toEqual([
      ["nonCommon", zh["bcm.controlType.nonCommon"]],
      ["common", zh["bcm.controlType.common"]],
    ]);
    for (const name of businessCombinationNumberFields) expect(input(name).value).toBe("");
  });

  it("case a: under common control the initial-cost table and a four-line entry replace the cost", async () => {
    await open("?sample=FA-39");
    chooseCommon();
    expect(cost()).toEqual([]);
    expect(initial()).toEqual(commonInitial);
    expect(entries()).toEqual([
      [zh["bcm.side.debit"], zh["bcm.account.investment"], "6,400,000.00"],
      [zh["bcm.side.debit"], zh["bcm.account.sharePremium"], "500,000.00"],
      [zh["bcm.side.debit"], zh["bcm.account.retainedEarnings"], "2,100,000.00"],
      [zh["bcm.side.credit"], zh["bcm.account.cash"], "9,000,000.00"],
    ]);
  });

  it("leaves out zero extra lines: c credits share premium, d′ has two lines", async () => {
    await open();
    fill(fa39Contrasts.premiumAdded.inputs);
    expect(entries()).toEqual([
      [zh["bcm.side.debit"], zh["bcm.account.investment"], "6,400,000.00"],
      [zh["bcm.side.credit"], zh["bcm.account.cash"], "6,000,000.00"],
      [zh["bcm.side.credit"], zh["bcm.account.sharePremium"], "400,000.00"],
    ]);
    fill(fa39Contrasts.equalBookShare.inputs);
    expect(entries()).toHaveLength(2);
  });

  it("says the scope before the inputs and the seven notes last, after the claims", async () => {
    await open("?sample=FA-39");
    const scope = document.querySelector(".bcm-inputs .bcm-note")?.textContent;
    expect(scope).toBe(zh["bcm.assume.scope"]);
    const result = [...(document.querySelector(".bcm-results-body")?.children ?? [])];
    const last = result.at(-1);
    const notes = [...(last?.querySelectorAll("li") ?? [])].map((li) => li.textContent);
    expect(notes).toHaveLength(7);
    expect(notes).toEqual(noteKeys.map((key) => zh[key]));
    const sentences = result.filter((element) => element.classList.contains("bcm-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("w1 shows the widest figures, 14 characters each", async () => {
    await open();
    fill(fa39Contrasts.w1.inputs);
    expect(cost()).toEqual([
      [zh["bcm.row.cost"], "999,999,999.99"],
      [zh["bcm.row.fairShare"], "500,099,999.99"],
      [zh["bcm.row.goodwill"], "499,900,000.00"],
      [zh["bcm.row.bargainGain"], "0.00"],
      [zh["bcm.row.nonControllingInterest"], "499,900,000.00"],
    ]);
  });
});

describe("FAMA-79 business-combination inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-39", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.businessCombination;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["bcm.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["bcm.privacy"])).toBeTruthy();
  });

  it("every value keeps the same six fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-39");
    const numberErrors = fa39FieldErrors.filter(
      ({ issues }) => !issues.some((issue) => issue.startsWith("controlType ")),
    );
    const values = [fa39Contrasts.common, fa39Contrasts.w1, fa39Contrasts.w2, ...numberErrors];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(7);
    }
  });

  it("Tab goes type, C, p, B, V, K, then 载入 FA-39, then ✦", async () => {
    await open();
    input("controlType").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(businessCombinationNumberFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("Enter on 载入 FA-39 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("sharePremium").value).toBe(fa39Inputs.sharePremium);
    expect(cost()).toEqual(sampleCost);
  });
});

describe("FAMA-79 business-combination layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label or an account only between words and keeps amounts on one line", () => {
    const css = source(`${pageDir}/business-combination.css`);
    expect(css).toMatch(/\.bcm-entry-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.bcm-table tbody th,\s*\.bcm-entry-table \.bcm-account \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  it("takes the reason and the deep link only from the shared calculator page (代码可读性)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("businessCombinationClaims(");
    }
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-39", [], en);
    expect(screen.getByRole("heading", { name: en["bcm.results"], level: 3 })).toBeTruthy();
    expect(cost(en)).toEqual([
      [en["bcm.row.cost"], "9,000,000.00"],
      [en["bcm.row.fairShare"], "8,000,000.00"],
      [en["bcm.row.goodwill"], "1,000,000.00"],
      [en["bcm.row.bargainGain"], "0.00"],
      [en["bcm.row.nonControllingInterest"], "2,000,000.00"],
    ]);
    expect(entries(en)).toEqual([
      ["Dr", "Long-term equity investment", "9,000,000.00"],
      ["Cr", "Cash at bank", "9,000,000.00"],
    ]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the business combination");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-39");
    expect(screen.getByText(en["bcm.privacy"])).toBeTruthy();
  });

  it("names the same bcm.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("bcm."))).toBe(true);
  });
});

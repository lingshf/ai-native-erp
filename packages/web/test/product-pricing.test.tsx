// FAMA-76 (D1310): the product-pricing page — MA-33's deep link with the two result tables, the
// three input groups, what the page discloses, the Tab order and input modes, "载入教学样例 MA-33"
// by keyboard, the label column at 390 px, theme-only colours, the shared calculator helpers, the
// English page and its keys. The field rules are in -fields, the claims in -claims, the ✦ state
// table in -state and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type ProductPricingField,
  productPricingFields,
} from "@erp/core/contracts/product-pricing";
import { ma33Contrasts, ma33FieldErrors, ma33Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { productPricingEn as en } from "../src/product-pricing/product-pricing-labels-en.ts";
import { productPricingZh as zh } from "../src/product-pricing/product-pricing-labels.ts";
import {
  explain,
  fill,
  input,
  open,
  press,
  pricing,
  rowsOf,
  sampleAmounts,
  sampleButton,
  samplePricing,
  type Text,
  tab,
} from "./product-pricing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = productPricingFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".pp-inputs input, .pp-inputs button"),
];
const emphasised = () =>
  [...document.querySelectorAll(".pp-table td.pp-emphasis")].map((cell) => cell.textContent);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/product-pricing";
const pageCss = () => source(`${pageDir}/product-pricing.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

/** The keyboard each field takes: the units produced a numeric keypad, the rest decimal. */
const inputModes: [ProductPricingField, string][] = [
  ["directMaterials", "decimal"],
  ["directLabour", "decimal"],
  ["variableOverhead", "decimal"],
  ["fixedOverhead", "decimal"],
  ["quantity", "numeric"],
  ["fullCostMarkup", "decimal"],
  ["variableCostMarkup", "decimal"],
  ["targetPrice", "decimal"],
  ["targetMargin", "decimal"],
];

describe("FAMA-76 product-pricing page", () => {
  it("opens MA-33 from ?sample=MA-33: the nine rows, then drops the sample from the address", async () => {
    await open("?sample=MA-33");
    for (const name of fields) expect(input(name).value).toBe(ma33Inputs[name]);
    expect(pricing()).toEqual(samplePricing);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/product-pricing"));
  });

  it("groups DM, DL, VOH, FOH, Q under unit cost, m1, m2 under cost-plus and TP, tm under target costing", async () => {
    await open();
    const groups = [...document.querySelectorAll(".pp-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([
      [
        "单位成本",
        ["pp-directMaterials", "pp-directLabour", "pp-variableOverhead", "pp-fixedOverhead"].concat(
          "pp-quantity",
        ),
      ],
      ["成本加成", ["pp-fullCostMarkup", "pp-variableCostMarkup"]],
      ["目标成本", ["pp-targetPrice", "pp-targetMargin"]],
    ]);
  });

  it("shows 成本加成定价 with five rows and 目标成本 with four, TP taken from the input", async () => {
    await open("?sample=MA-33");
    const tables = [...document.querySelectorAll(".pp-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["成本加成定价", 5],
      ["目标成本", 4],
    ]);
    expect(zh["pp.row.unitTargetProfit"]).toBe("减：单位目标利润");
    expect(zh["pp.row.costGap"]).toBe("成本差距（单位制造成本 − 目标成本）");
  });

  it("notes the sign in the target table's head and emphasises only a negative gap, with its minus sign", async () => {
    await open("?sample=MA-33");
    const note = document.querySelectorAll(".pp-table thead .pp-sign-note");
    expect([...note].map((cell) => cell.closest("table")?.getAttribute("aria-label"))).toEqual([
      zh["pp.targetCosting"],
    ]);
    expect(note[0]?.textContent).toBe(zh["pp.signNote"]);
    expect(emphasised()).toEqual([]);
    fill(ma33Contrasts.noFixedOverhead.inputs);
    expect(emphasised()).toEqual(["−31.25"]);
    fill(ma33Contrasts.w2.inputs);
    expect(emphasised()).toEqual(["−9,999,999.98"]);
    fill(ma33Contrasts.gapZero.inputs);
    expect(emphasised()).toEqual([]);
  });

  it("says five notes before the inputs and the selling-and-administrative note last, after the claims", async () => {
    await open("?sample=MA-33");
    const notes = [...document.querySelectorAll(".pp-assumptions li")].map((li) => li.textContent);
    expect(notes).toHaveLength(5);
    expect(notes[0]).toContain("销售和管理费用不计入单位成本");
    const result = [...(document.querySelector(".pp-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["pp.simplified"]);
    expect(last?.textContent).toContain("销售和管理费用不计入单位成本，这是教学简化");
    const sentences = result.filter((element) => element.classList.contains("pp-claim"));
    expect(sentences).toHaveLength(3);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });
});

describe("FAMA-76 product-pricing inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-33", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.productPricing;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["pp.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["pp.privacy"])).toBeTruthy();
  });

  it("every value keeps the same nine fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-33");
    const values = [
      ma33Contrasts.lowerVolume,
      ma33Contrasts.w1,
      ma33Contrasts.w2,
      ...ma33FieldErrors,
    ];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(10);
    }
  });

  it("Tab goes DM, DL, VOH, FOH, Q, m1, m2, TP, tm, then 载入 MA-33, then ✦", async () => {
    await open();
    input("directMaterials").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(inputModes)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 MA-33 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("targetMargin").value).toBe(ma33Inputs.targetMargin);
    expect(pricing()).toEqual(samplePricing);
  });
});

describe("FAMA-76 product-pricing layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = source(`${pageDir}/product-pricing.css`);
    expect(css).toMatch(/\.pp-table th,\s*\.pp-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.pp-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  it("takes the reason and the deep link only from the shared calculator page and calculates once (代码可读性)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("productPricingClaims(");
      return [...text.matchAll(/calculateProductPricing\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-33", [], en);
    expect(screen.getByRole("heading", { name: en["pp.results"], level: 3 })).toBeTruthy();
    expect(pricing(en)).toEqual(rowsOf(en, sampleAmounts));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the product pricing");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-33");
    expect(screen.getByText(en["pp.privacy"])).toBeTruthy();
  });

  it("names the same pp.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("pp."))).toBe(true);
  });
});

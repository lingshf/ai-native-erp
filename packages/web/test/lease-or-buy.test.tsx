// FAMA-77 (D1311): the lease-or-buy page — MA-34's deep link with the three result tables, the
// three input groups, what the page discloses, the six fixed notes, "载入教学样例 MA-34" by
// keyboard, the label column at 390 px, theme-only colours, the shared calculator helpers, the
// English page and its keys. The field rules and the keyboard are in -fields, the claims and the
// whole-set rule in -claims, the ✦ state table in -state and the async events in -races and
// -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { leaseOrBuyFields } from "@erp/core/contracts/lease-or-buy";
import { ma34Contrasts, ma34Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { leaseOrBuyEn as en } from "../src/lease-or-buy/lease-or-buy-labels-en.ts";
import { leaseOrBuyZh as zh } from "../src/lease-or-buy/lease-or-buy-labels.ts";
import {
  explain,
  figures,
  fill,
  input,
  open,
  rowsOf,
  sampleButton,
  sampleFigures,
  sampleValues,
  type Text,
} from "./lease-or-buy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const emphasised = () =>
  [...document.querySelectorAll(".lb-table td.lb-emphasis")].map((cell) => cell.textContent);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/lease-or-buy";
const pageCss = () => source(`${pageDir}/lease-or-buy.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-77 lease-or-buy page", () => {
  it("opens MA-34 from ?sample=MA-34: the fifteen rows, then drops the sample from the address", async () => {
    await open("?sample=MA-34");
    for (const name of leaseOrBuyFields) expect(input(name).value).toBe(ma34Inputs[name]);
    expect(figures()).toEqual(sampleFigures);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/lease-or-buy"));
  });

  it("groups P, T, n under the asset, L, R under the cash flows and t, rd, rp under the rates", async () => {
    await open();
    const groups = [...document.querySelectorAll(".lb-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([
      ["设备与租期", ["lb-purchaseCost", "lb-taxLife", "lb-leaseTerm"]],
      ["租金与残值", ["lb-annualRent", "lb-residualProceeds"]],
      ["税率与折现率", ["lb-taxRate", "lb-borrowingRate", "lb-residualRate"]],
    ]);
  });

  it("titles the results 计算结果 and shows three tables of 3, 9 and 3 rows", async () => {
    await open("?sample=MA-34");
    expect(screen.getByRole("heading", { name: "计算结果", level: 3 })).toBeTruthy();
    const tables = [...document.querySelectorAll(".lb-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["折现参数", 3],
      ["购买方案", 9],
      ["租赁方案", 3],
    ]);
    expect(zh["lb.row.gainTax"]).toBe("利得所得税（负数为抵税）");
    expect(zh["lb.row.netAdvantageOfLeasing"]).toBe(
      "净租赁优势（购买的净成本现值 − 税后租金现值）",
    );
  });

  it("notes the sign in the signed tables' heads and emphasises negative G, TG and NAL with their minus signs", async () => {
    await open("?sample=MA-34");
    const notes = [...document.querySelectorAll(".lb-table thead .lb-sign-note")];
    expect(notes.map((cell) => cell.closest("table")?.getAttribute("aria-label"))).toEqual([
      zh["lb.buying"],
      zh["lb.leasing"],
    ]);
    expect(notes[0]?.textContent).toBe("负数带负号。");
    expect(emphasised()).toEqual(["−100,000.00", "−25,000.00"]);
    fill(ma34Contrasts.higherRent.inputs);
    expect(emphasised()).toEqual(["−100,000.00", "−25,000.00", "−1,937.63"]);
    fill(ma34Contrasts.gainLowerRent.inputs);
    expect(emphasised()).toEqual([]);
  });

  it("says the scope before the inputs and the six fixed notes last, after the claims", async () => {
    await open("?sample=MA-34");
    expect(document.querySelector(".lb-inputs .lb-scope")?.textContent).toBe(zh["lb.assume.scope"]);
    const result = [...(document.querySelector(".lb-results-body")?.children ?? [])];
    const notes = result.at(-1);
    expect([...(notes?.querySelectorAll("li") ?? [])].map((li) => li.textContent)).toEqual([
      zh["lb.note.rent"],
      zh["lb.note.depreciation"],
      zh["lb.note.residual"],
      zh["lb.note.excluded"],
      zh["lb.note.rates"],
      zh["lb.note.factors"],
    ]);
    const sentences = result.filter((element) => element.classList.contains("lb-claim"));
    expect(sentences).toHaveLength(3);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(notes as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-34", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.leaseOrBuy;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["lb.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["lb.privacy"])).toBeTruthy();
  });
});

describe("FAMA-77 lease-or-buy layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every value on one line", () => {
    const css = source(`${pageDir}/lease-or-buy.css`);
    expect(css).toMatch(/\.lb-table th,\s*\.lb-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.lb-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])color\s*:([^;]+);/gu)];
    expect(colours.length).toBeGreaterThan(0);
    for (const [, colour] of colours) expect(colour).toMatch(/^\s*var\(--color-[a-z-]+\)\s*$/u);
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
      expect(text, file).not.toMatch(/\bdisabled=/u);
      expect(text, file).not.toContain("leaseOrBuyClaims(");
      return [...text.matchAll(/calculateLeaseOrBuy\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-34", [], en);
    expect(screen.getByRole("heading", { name: "Results", level: 3 })).toBeTruthy();
    expect(figures(en)).toEqual(rowsOf(en, sampleValues));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the lease-or-buy decision");
    expect(sampleButton(en).textContent).toBe("Load teaching sample MA-34");
    expect(screen.getByText(en["lb.privacy"])).toBeTruthy();
  });

  it("names the same lb.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("lb."))).toBe(true);
  });
});

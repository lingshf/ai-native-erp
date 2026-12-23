// FAMA-86 (D1331): the equity-method-transition page — FA-42's deep link with its four tables and
// every row label in Chinese and English word for word, the four input groups, negative amounts
// with U+2212, the claims then the seven fixed notes, what the page discloses, "载入教学样例 FA-42",
// the label column at 390 px, theme-only colours, the shared calculator helpers and the English
// page and its keys. The field rules, Tab order and input modes are in -fields, the claims and whole-set rules per contrast in -claims, the ✦ state table in -state and
// -state-paths and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { equityMethodTransitionFields as fields } from "@erp/core/contracts/equity-method-transition";
import { fa42Contrasts, fa42Inputs } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { equityMethodTransitionEn as en } from "../src/equity-method-transition/equity-method-transition-labels-en.ts";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
import {
  disposal,
  earnings,
  explain,
  fill,
  input,
  open,
  resetPage,
  sampleAmounts,
  sampleButton,
  sampleTables,
  type Text,
  tables,
  tablesOf,
} from "./equity-method-transition-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/equity-method-transition";
const pageCss = () =>
  source(`${pageDir}/equity-method-transition.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const labels = (t: Text) => tables(t).map((rows) => rows.map(([label]) => label));

/** The seven fixed notes (口径), in the labels' (the spec's) order. */
const noteKeys = Object.keys(zh).filter((key) => key.startsWith("emt.scope.")) as (keyof Text)[];

/** The task's sample tables' row labels, word for word: one row a line, a blank line between. */
const tablesText = (text: string) =>
  text
    .trim()
    .split("\n\n")
    .map((rows) => rows.split("\n"));
const rowLabels = {
  zh: tablesText(`
处置价款
减：处置部分的账面价值
处置损益（损失为负）

原投资成本
减：处置部分的账面价值
剩余投资成本
剩余比例享有的取得日可辨认净资产公允价值份额
成本与份额的差额（商誉为正）
调整投资成本（计入留存收益）

剩余投资成本
加：调整投资成本
加：以前年度净损益扣除现金股利的份额（计入留存收益）
加：本年处置前净损益的份额（计入投资收益）
加：其他综合收益的份额（计入其他综合收益）
追溯调整后的账面价值

调整留存收益合计
其中：盈余公积
其中：未分配利润
处置损益（损失为负）
加：本年处置前净损益的份额
本年投资收益合计
`),
  en: tablesText(`
Disposal proceeds
Less: carrying amount of the portion sold
Gain on disposal (loss negative)

Original investment cost
Less: carrying amount of the portion sold
Remaining cost
Share of acquisition-date fair net assets at the retained percentage
Difference between cost and share (goodwill positive)
Cost adjustment (to retained earnings)

Remaining cost
Add: cost adjustment
Add: share of prior years' profit less dividends (to retained earnings)
Add: share of this year's profit before the disposal (to investment income)
Add: share of OCI (to OCI)
Adjusted carrying amount

Retained earnings adjustment
Of which: surplus reserve
Of which: undistributed profit
Gain on disposal (loss negative)
Add: share of this year's profit before the disposal
Investment income for the year
`),
};

describe("FAMA-86 equity-method-transition page", () => {
  it("opens FA-42 from ?sample=FA-42: the four tables of the sample, then drops the sample", async () => {
    await open("?sample=FA-42");
    for (const name of fields) expect(input(name).value).toBe(fa42Inputs[name]);
    expect(tables()).toEqual(sampleTables);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/equity-method-transition"));
  });

  it("starts with every value empty; a click on 载入教学样例 FA-42 fills the sample", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa42Inputs[name]);
    expect(tables()).toEqual(sampleTables);
  });

  it("shows d's disposal loss with U+2212, as the site's amounts do", async () => {
    await open();
    fill(fa42Contrasts.disposalLoss.inputs);
    expect(disposal()[2]?.[1]).toBe("\u2212200,000.00");
    expect(earnings()[3]?.[1]).toBe("\u2212200,000.00");
    expect(sampleAmounts.flat().join("")).not.toContain("-");
  });

  it("groups the values under 原投资, 本次处置, 被投资单位自取得日起的变动 and 留存收益", async () => {
    await open();
    const groups = [...document.querySelectorAll(".emt-inputs fieldset")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "原投资",
      "本次处置",
      "被投资单位自取得日起的变动",
      "留存收益",
    ]);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup.map((names) => names.length)).toEqual([3, 2, 4, 1]);
    expect(inGroup.flat()).toEqual(fields);
  });

  it("shows four two-column tables of 3, 6, 6 and 6 rows, headed 项目 and 金额", async () => {
    await open("?sample=FA-42");
    const shown = [...document.querySelectorAll(".emt-table")];
    expect(shown.map((table) => table.getAttribute("aria-label"))).toEqual([
      "处置部分",
      "初始投资成本的比较",
      "追溯调整后的账面价值",
      "留存收益与本年投资收益",
    ]);
    for (const table of shown) {
      const head = [...table.querySelectorAll("thead th")].map((th) => th.textContent);
      expect(head).toEqual(["项目", "金额"]);
    }
    expect(shown.map((table) => table.querySelectorAll("tbody tr").length)).toEqual([3, 6, 6, 6]);
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("names every row as the sample tables do, word for word, in %s", async (_l, t) => {
    await open("?sample=FA-42", [], t as Text);
    expect(labels(t as Text)).toEqual(rowLabels[t === zh ? "zh" : "en"]);
  });
  it("says the two claims below the tables, then the seven scope notes last", async () => {
    await open("?sample=FA-42");
    const result = [...(document.querySelector(".emt-results-body")?.children ?? [])];
    const notes = [...(result.at(-1)?.querySelectorAll("li") ?? [])].map((li) => li.textContent);
    expect(notes).toHaveLength(7);
    expect(notes).toEqual(noteKeys.map((key) => zh[key]));
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("emt-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 3, result.length - 2]);
    expect(result.slice(0, -3).some((element) => element.querySelector(".emt-table"))).toBe(true);
  });
});

describe("FAMA-86 equity-method-transition inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-42", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.equityMethodTransition;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["emt.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["emt.privacy"])).toBeTruthy();
  });
});

describe("FAMA-86 equity-method-transition layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps amounts on one line", () => {
    const css = source(`${pageDir}/equity-method-transition.css`);
    expect(css).toMatch(/\.emt-table th,\s*\.emt-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.emt-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  it("takes the reason and the deep link only from the shared calculator page and calculates once (rule 30)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    const calls = files.flatMap((file) => {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("equityMethodTransitionClaims(");
      return [...text.matchAll(/calculateEquityMethodTransition\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-42", [], en);
    expect(screen.getByRole("heading", { name: en["emt.results"], level: 3 })).toBeTruthy();
    expect(tables(en)).toEqual(tablesOf(sampleAmounts, en));
    expect(explain(en).getAttribute("aria-label")).toBe(
      "Interpret the change from cost to equity method",
    );
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-42");
    expect(screen.getByText(en["emt.privacy"])).toBeTruthy();
  });

  it("names the same emt.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("emt."))).toBe(true);
  });
});

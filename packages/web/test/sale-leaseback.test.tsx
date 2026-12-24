// FAMA-88 (D1336): the sale-and-leaseback page — FA-43's deep link, its three tables and every row
// label word for word in zh/en, the off-market row, the input groups, claims then notes, disclosure,
// layout, theme colours, shared helpers, the English notes and keys. Other behaviour:
// sale-leaseback-*.test.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { saleLeasebackNumberFields as fields } from "@erp/core/contracts/sale-leaseback";
import { fa43Contrasts, fa43Inputs, fa43SaleLeaseback } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { saleLeasebackEn as en } from "../src/sale-leaseback/sale-leaseback-labels-en.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
import {
  explain,
  fill,
  input,
  open,
  radio,
  resetPage,
  sampleButton,
  type Text,
  tables,
  tablesOf,
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/sale-leaseback";
const pageCss = () => source(`${pageDir}/sale-leaseback.css`).replace(/\/\*[\s\S]*?\*\//gu, "");
const sample = { inputs: fa43Inputs, expected: fa43SaleLeaseback.expected };
const labels = () => tables().map(([title, rows]) => [title, ...rows.map(([label]) => label)]);

const scopeKeys = (prefix: string) =>
  Object.keys(zh).filter(
    (key) => key.startsWith(prefix) && !key.slice(prefix.length).includes("."),
  );
const noteKeys = scopeKeys("slb.scope.") as (keyof Text)[];
const saleNoteKeys = scopeKeys("slb.scope.sale.") as (keyof Text)[];

const tablesText = (text: string) =>
  text
    .trim()
    .split("\n\n")
    .map((rows) => rows.split("\n"));
const rowLabels = {
  zh: tablesText(`
租回付款额现值
年金现值系数
租赁付款额现值
减：额外融资（转让价格高于公允价值的部分）
按市场条款计算的租回付款额现值

使用权资产与利得
资产账面价值
使用权资产（账面价值 × 租回现值 ÷ 公允价值）
资产公允价值
减：资产账面价值
处置利得总额
其中：确认的资产处置损益（转让给出租人的权利）
其中：保留部分（不确认）

会计分录
银行存款
使用权资产
固定资产（账面价值）
租赁负债
长期应付款（额外融资）
资产处置损益
合计
`),
  en: tablesText(`
Leaseback present value
Annuity factor
Present value of lease payments
Less: extra financing (price above fair value)
Leaseback value at market terms

Right-of-use asset and gain
Carrying amount of the asset
Right-of-use asset (carrying amount × leaseback value ÷ fair value)
Fair value of the asset
Less: carrying amount of the asset
Total gain on the transfer
Of which: gain recognised (rights passed to the lessor)
Of which: retained (not recognised)

Journal entry
Cash at bank
Right-of-use asset
Property, plant and equipment (carrying amount)
Lease liability
Long-term payable (extra financing)
Gain on asset disposal
Total
`),
};

describe("FAMA-88 sale-and-leaseback page", () => {
  it("opens FA-43 from ?sample=FA-43: the three tables of the sample, then drops the sample", async () => {
    await open("?sample=FA-43");
    for (const name of fields) expect(input(name).value).toBe(fa43Inputs[name]);
    expect(radio("sale").checked).toBe(true);
    expect(tables()).toEqual(tablesOf(sample));
    await vi.waitFor(() => expect(window.location.hash).toBe("#/sale-leaseback"));
  });

  it("starts with 属于销售 and every value empty; 载入教学样例 FA-43 fills the sample", async () => {
    await open();
    expect(radio("sale").checked).toBe(true);
    expect(radio("notSale").checked).toBe(false);
    for (const name of fields) expect(input(name).value).toBe("");
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa43Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it("shows the sample's figures as the task book prints them", async () => {
    await open("?sample=FA-43");
    const cells = tables().flatMap(([, rows]) => rows.flat());
    const figures = ["7.7217", "3,706,432.77", "3,306,432.77", "1,983,859.66", "677,426.89"];
    for (const figure of [...figures, "1,322,573.11", "7,383,859.66"])
      expect(cells).toContain(figure);
  });

  it("groups the choice and values under 转让 and 租回", async () => {
    await open();
    const groups = [...document.querySelectorAll(".slb-inputs fieldset.slb-group")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "转让",
      "租回",
    ]);
    expect(groups[0]?.contains(radio("sale"))).toBe(true);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup.map((names) => names.length)).toEqual([3, 3]);
    expect(inGroup.flat()).toEqual(fields);
  });

  it("heads the amount tables 项目 and 金额 and the entry 科目, 借方 and 贷方", async () => {
    await open("?sample=FA-43");
    const head = (table: Element) =>
      [...table.querySelectorAll("thead th")].map((th) => th.textContent);
    const shown = [...document.querySelectorAll(".slb-table")];
    expect(shown.map(head)).toEqual([
      ["项目", "金额"],
      ["项目", "金额"],
      ["科目", "借方", "贷方"],
    ]);
    expect(shown.map((table) => table.querySelectorAll("tbody tr").length)).toEqual([4, 7, 7]);
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("names every row as the sample tables do, word for word, in %s", async (_l, t) => {
    await open("?sample=FA-43", [], t as Text);
    expect(labels()).toEqual(rowLabels[t === zh ? "zh" : "en"]);
  });

  it("adds the prepaid rent below fair value and drops the long-term payable (c)", async () => {
    await open("?sample=FA-43");
    fill({ price: fa43Contrasts.belowFair.inputs.price });
    expect(tables()).toEqual(tablesOf(fa43Contrasts.belowFair));
    expect(labels()[0]?.[3]).toBe("加：预付租金（转让价格低于公允价值的部分）");
    expect(labels()[2]).not.toContain("长期应付款（额外融资）");
  });

  it("shows neither off-market row at fair value: three rows and no payable (f)", async () => {
    await open("?sample=FA-43");
    fill({ price: fa43Contrasts.atFair.inputs.price });
    expect(tables()).toEqual(tablesOf(fa43Contrasts.atFair));
    expect(tables()[0]?.[1]).toHaveLength(3);
    expect(tables()[2]?.[1]).toHaveLength(6);
  });

  it("says the two claims below the tables, then the six scope notes last, the sale's in six parts", async () => {
    await open("?sample=FA-43");
    const result = [...(document.querySelector(".slb-results-body")?.children ?? [])];
    const items = [...(result.at(-1)?.querySelectorAll(".slb-scope > li") ?? [])];
    const notes = items.map((li) => li.firstChild?.textContent);
    expect(notes).toHaveLength(6);
    expect(notes).toEqual(noteKeys.map((key) => zh[key]));
    const parts = [...(items[2]?.querySelectorAll(".slb-scope-parts > li") ?? [])];
    expect(parts.map((li) => li.textContent)).toEqual(saleNoteKeys.map((key) => zh[key]));
    expect(saleNoteKeys).toHaveLength(6);
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("slb-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 3, result.length - 2]);
    expect(result.slice(0, -3).some((element) => element.querySelector(".slb-table"))).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-43", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.saleLeaseback;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["slb.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["slb.privacy"])).toBeTruthy();
  });
});

describe("FAMA-88 sale-and-leaseback layout, sources and English", () => {
  it("at 390 px wraps a row's label only between words and keeps amounts on one line", () => {
    const css = source(`${pageDir}/sale-leaseback.css`);
    expect(css).toMatch(/\.slb-table th,\s*\.slb-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.slb-table tbody th \{\s*min-inline-size: 9\.25rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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
      expect(text, file).not.toContain("saleLeasebackClaims(");
      expect(text, file).not.toMatch(/\bdisabled[=:]/u);
      return [...text.matchAll(/calculateSaleLeaseback\(/gu)];
    });
    expect(calls).toHaveLength(1);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-43", [], en);
    expect(screen.getByRole("heading", { name: en["slb.results"], level: 3 })).toBeTruthy();
    expect(tables()).toEqual(tablesOf(sample, en));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the sale and leaseback");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-43");
    screen.getByRole("heading", { level: 2, name: "Sale and leaseback (seller-lessee)" });
  });

  it("shows the six scope notes in English, the sale's in six parts, each word for word", async () => {
    await open("?sample=FA-43", [], en);
    const items = [...document.querySelectorAll(".slb-scope > li")];
    const notes = items.map((li) => li.firstChild?.textContent);
    expect(notes).toHaveLength(6);
    expect(notes).toEqual(noteKeys.map((key) => en[key]));
    const parts = [...(items[2]?.querySelectorAll(".slb-scope-parts > li") ?? [])];
    expect(parts).toHaveLength(6);
    expect(parts.map((li) => li.textContent)).toEqual(saleNoteKeys.map((key) => en[key]));
  });

  it("names the same slb.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("slb."))).toBe(true);
  });
});

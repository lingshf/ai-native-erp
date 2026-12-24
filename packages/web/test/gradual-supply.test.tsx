// FAMA-95 (D1353): the gradual supply page — MA-44's deep link with the make-or-buy table and its
// row and column names word for word (界面可读性 6), buying's delivery days "—", the "加：" row and
// the bold total, the units note and the three field groups before the inputs, the two claims,
// the always-shown rounding footnote and the simplifications, the teaching tip, what the page
// discloses and the widest values. The label column, theme-only colours, the shared calculator
// helpers and the English page are in -layout; the disclosure, the eight fields and "载入教学样例
// MA-44" by keyboard in -inputs; the field rules in -fields, the claims and the whole-set rule in
// -claims, the ✦ state table in -state and -state-paths and the async events in -races and
// -loading. As FAMA-93's safety-stock.test.tsx.
import { gradualSupplyFields, gradualSupplyTeaching } from "@erp/core/contracts/gradual-supply";
import { ma44Contrasts, ma44Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ma44Form } from "../src/gradual-supply/gradual-supply-form.ts";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import { gradualSupplyEn as en } from "../src/gradual-supply/gradual-supply-labels-en.ts";
import {
  fill,
  input,
  open,
  resultTable,
  rowsOf,
  sampleRows,
  shown,
  type Text,
} from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

/** The task book's row and column names ("样例 MA-44", "页面"), word for word. */
const names = {
  zh: {
    head: ["项目", "自制", "外购"],
    title: "自制与外购",
    rows: [
      "单位储存变动成本",
      "经济批量",
      "每批送货天数",
      "最高库存",
      "平均库存",
      "年批次",
      "存货相关总成本",
      "加：购置成本",
      "总成本",
    ],
  },
  en: {
    head: ["Item", "Make", "Buy"],
    title: "Make or buy",
    rows: [
      "Carrying cost per unit",
      "Economic lot",
      "Delivery days per lot",
      "Peak stock",
      "Average stock",
      "Lots per year",
      "Inventory cost",
      "Add: acquisition cost",
      "Total cost",
    ],
  },
} as const;

describe("FAMA-95 gradual supply page", () => {
  it("fills the page's MA-44 with the textbook's own inputs", () => {
    expect(ma44Form).toEqual(ma44Inputs);
  });

  it("opens MA-44 from ?sample=MA-44: the table, then drops the sample from the address", async () => {
    await open("?sample=MA-44");
    for (const name of gradualSupplyFields) expect(input(name).value).toBe(ma44Inputs[name]);
    expect(resultTable()).toEqual(sampleRows);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/gradual-supply"));
  });

  it("shows the book's sample table: making's lot 3,000 at 12,240.00, buying's 300 at 14,640.00", async () => {
    await open("?sample=MA-44");
    const tables = [...document.querySelectorAll(".gs-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([["自制与外购", 9]]);
    expect(resultTable()).toEqual([
      ["单位储存变动成本", "0.60", "0.80"],
      ["经济批量", "3,000.00", "300.00"],
      ["每批送货天数", "60.00", "—"],
      ["最高库存", "2,400.00", "300.00"],
      ["平均库存", "1,200.00", "150.00"],
      ["年批次", "1.20", "12.00"],
      ["存货相关总成本", "1,440.00", "240.00"],
      ["加：购置成本", "10,800.00", "14,400.00"],
      ["总成本", "12,240.00", "14,640.00"],
    ]);
  });

  it("heads each row with a row header and each column with a column header", async () => {
    await open("?sample=MA-44");
    const heads = [...document.querySelectorAll(".gs-table thead th")];
    expect(heads.map((cell) => cell.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    const rows = [...document.querySelectorAll(".gs-table tbody tr")];
    for (const row of rows) {
      expect(row.firstElementChild?.tagName).toBe("TH");
      expect(row.firstElementChild?.getAttribute("scope")).toBe("row");
      expect(row.querySelectorAll("td.num")).toHaveLength(2);
    }
    expect(rows.at(-1)?.textContent).toContain("总成本");
  });

  it("contrasts show their own figures: b's lot 9,000.00, c's 1,500.00, h's 7.63 lots", async () => {
    await open();
    const { highSetup, costlyMake, halfUp } = ma44Contrasts;
    for (const contrast of [highSetup, costlyMake, halfUp]) {
      fill(contrast.inputs);
      expect(resultTable()).toEqual(rowsOf(contrast));
    }
    expect(resultTable()[5]).toEqual(["年批次", "7.63", "12.20"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-44", [], t as Text);
    expect(listed(".gs-table thead th")).toEqual(names[language].head);
    expect(listed(".gs-results-body h4")).toEqual([names[language].title]);
    expect(listed(".gs-table tbody th")).toEqual(names[language].rows);
  });

  it("puts the table, the two claims, the rounding footnote, then the seven simplifications", async () => {
    await open("?sample=MA-44");
    expect(listed(".gs-group legend")).toEqual(["需求", "自制（陆续供应）", "外购（一次到货）"]);
    expect(document.querySelector(".gs-inputs .gs-note")?.textContent).toBe(zh["gs.assume.units"]);
    const result = [...(document.querySelector(".gs-results-body")?.children ?? [])];
    expect(result.at(-1)?.querySelector("p")?.textContent).toBe(zh["gs.simplified"]);
    expect(listed(".gs-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("gs-claim"));
    expect(sentences).toHaveLength(2);
    const footnote = result.at(-2);
    expect(footnote?.textContent).toBe(zh["gs.rounding"]);
    expect(zh["gs.rounding"]).toBe(
      "各值由精确值分别舍入；单位储存变动成本很小时可能显示 0.00；判断都按精确值，两列总成本显示相同时仍可能有高低。",
    );
    const table = result.findIndex((element) => element.querySelector(".gs-table"));
    const order = sentences.map((claim) => result.indexOf(claim));
    expect(order.every((at) => at > table && at < result.indexOf(footnote as Element))).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["gs.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-44", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["gs.teachingTitle"] });
      const teaching = gradualSupplyTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["gs.teachingTitle"] })).toBeNull();
    },
  );

  it.each([
    ["w", ma44Contrasts.widestLot, [1, 1], "44,721,356,866,714.19"],
    ["w2", ma44Contrasts.widestCost, [8, 2], "10,004,471,035,686.68"],
    ["w3", ma44Contrasts.widestDays, [2, 1], "316,227,748,624.31"],
  ] as const)("keeps the widest values whole (%s)", async (_w, contrast, [row, column], value) => {
    await open();
    fill(contrast.inputs);
    expect(resultTable()).toEqual(rowsOf(contrast));
    expect(resultTable()[row]?.[column]).toBe(value);
  });
});

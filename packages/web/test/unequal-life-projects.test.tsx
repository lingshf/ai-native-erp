// FAMA-97 (D1362): the unequal-life projects page — MA-45's deep link with the common period, the
// one table and its row and column names word for word (界面可读性), the units note and the three
// field groups before the inputs, the two claims, the always-shown rounding footnote and the
// simplifications, the teaching tip, what the page discloses, "−" for a negative figure and the
// widest values. The label column, theme-only colours and the English page are in -layout; the
// disclosure, the seven fields and "载入教学样例 MA-45" by keyboard in -inputs; the field rules in
// -fields, the claims and the whole-set rule in -claims, the ✦ state table in -state and
// -state-paths and the async events in -races and -loading. As FAMA-95's gradual-supply.test.tsx.
import {
  unequalLifeProjectsFields,
  unequalLifeProjectsTeaching,
} from "@erp/core/contracts/unequal-life-projects";
import { ma45Contrasts, ma45Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ma45Form } from "../src/unequal-life-projects/unequal-life-projects-form.ts";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import { unequalLifeProjectsEn as en } from "../src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import {
  commonLife,
  fill,
  input,
  open,
  resultTable,
  rowsOf,
  sampleRows,
  shown,
  type Text,
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

/** The task book's row and column names ("样例 MA-45", "页面"), word for word. */
const names = {
  zh: {
    head: ["项目", "项目 A", "项目 B"],
    title: "等额年金与共同年限",
    rows: ["年金现值系数", "净现值", "等额年金", "共同年限内投资次数", "共同年限净现值"],
  },
  en: {
    head: ["Item", "Project A", "Project B"],
    title: "Equivalent annuity and common period",
    rows: [
      "Annuity factor",
      "Net present value",
      "Equivalent annuity",
      "Times invested over the common period",
      "NPV over the common period",
    ],
  },
} as const;

describe("FAMA-97 unequal-life projects page", () => {
  it("fills the page's MA-45 with the textbook's own inputs", () => {
    expect(ma45Form).toEqual(ma45Inputs);
  });

  it("opens MA-45 from ?sample=MA-45: the table, then drops the sample from the address", async () => {
    await open("?sample=MA-45");
    for (const name of unequalLifeProjectsFields) expect(input(name).value).toBe(ma45Inputs[name]);
    expect(resultTable()).toEqual(sampleRows);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/unequal-life-projects"));
  });

  it("shows the book's sample: a common period of 6 years and A's 20,855.25 over it", async () => {
    await open("?sample=MA-45");
    expect(commonLife()).toBe("共同年限：6 年");
    const tables = [...document.querySelectorAll(".ulp-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([["等额年金与共同年限", 5]]);
    expect(resultTable()).toEqual([
      ["年金现值系数", "2.4869", "4.3553"],
      ["净现值", "11,908.34", "14,210.43"],
      ["等额年金", "4,788.52", "3,262.82"],
      ["共同年限内投资次数", "2", "1"],
      ["共同年限净现值", "20,855.25", "14,210.43"],
    ]);
  });

  it("heads each row with a row header and each column with a column header", async () => {
    await open("?sample=MA-45");
    const heads = [...document.querySelectorAll(".ulp-table thead th")];
    expect(heads.map((cell) => cell.getAttribute("scope"))).toEqual(["col", "col", "col"]);
    for (const row of document.querySelectorAll(".ulp-table tbody tr")) {
      expect(row.firstElementChild?.tagName).toBe("TH");
      expect(row.firstElementChild?.getAttribute("scope")).toBe("row");
      expect(row.querySelectorAll("td.num")).toHaveLength(2);
    }
  });

  it("shows a negative figure with “−”: g's net present values −3,091.66 and −4,789.57", async () => {
    await open();
    const { neitherMisleads, agreesB, belowZeroA } = ma45Contrasts;
    for (const contrast of [agreesB, belowZeroA, neitherMisleads]) {
      fill(contrast.inputs);
      expect(resultTable()).toEqual(rowsOf(contrast));
    }
    expect(resultTable()[1]).toEqual(["净现值", "−3,091.66", "−4,789.57"]);
    expect(shown()).not.toContain("-3");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-45", [], t as Text);
    expect(listed(".ulp-table thead th")).toEqual(names[language].head);
    expect(listed(".ulp-results-body h4")).toEqual([names[language].title]);
    expect(listed(".ulp-table tbody th")).toEqual(names[language].rows);
    expect(commonLife()).toBe(t["ulp.commonLife"].replace("{years}", "6"));
  });

  it("puts the table, the two claims, the rounding footnote, then the seven simplifications", async () => {
    await open("?sample=MA-45");
    expect(listed(".ulp-group legend")).toEqual(["项目 A", "项目 B", "折现"]);
    expect(document.querySelector(".ulp-inputs .ulp-note")?.textContent).toBe(
      zh["ulp.assume.units"],
    );
    const result = [...(document.querySelector(".ulp-results-body")?.children ?? [])];
    expect(result.at(-1)?.querySelector("p")?.textContent).toBe(zh["ulp.simplified"]);
    expect(listed(".ulp-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("ulp-claim"));
    expect(sentences).toHaveLength(2);
    const footnote = result.at(-2);
    expect(footnote?.textContent).toBe(zh["ulp.rounding"]);
    expect(zh["ulp.rounding"]).toBe(
      "各值由精确值分别舍入一次；论断按精确值判定：净现值显示为 0.00 时可能略大于或小于零，两个等额年金显示相同时仍可能有高低。",
    );
    const table = result.findIndex((element) => element.querySelector(".ulp-table"));
    const order = sentences.map((claim) => result.indexOf(claim));
    expect(order.every((at) => at > table && at < result.indexOf(footnote as Element))).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["ulp.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-45", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["ulp.teachingTitle"] });
      const teaching = unequalLifeProjectsTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["ulp.teachingTitle"] })).toBeNull();
    },
  );

  it.each([
    ["w", ma45Contrasts.widestPeriod, "380", [4, 2], "−56,728,345.90"],
    ["w″", ma45Contrasts.widestAmount, "11", [4, 2], "−104,713,045.10"],
  ] as const)("keeps the widest values whole (%s)", async (_w, contrast, years, at, value) => {
    await open();
    fill(contrast.inputs);
    expect(commonLife()).toBe(`共同年限：${years} 年`);
    expect(resultTable()).toEqual(rowsOf(contrast));
    expect(resultTable()[at[0]]?.[at[1]]).toBe(value);
  });
});

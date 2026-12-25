// FAMA-99 (D1365): the capital structure page — MA-46's deep link with the after-tax EBIT, the
// three plan tables and their row and column names word for word (界面可读性), the units note and
// the four field groups before the inputs, the two claims, the always-shown rounding footnote and
// the simplifications, the teaching tip, what the page discloses and the widest and tiniest
// values. The label column, theme-only colours and the English page are in -layout; the
// disclosure, the thirteen fields and "载入教学样例 MA-46" by keyboard in -inputs; the field rules
// in -fields, the claims and the whole-set rules in -claims, the ✦ state table in -state and
// -state-paths and the async events in -races and -loading. As FAMA-97's
// unequal-life-projects.test.tsx.
import {
  capitalStructureFields,
  capitalStructureTeaching,
} from "@erp/core/contracts/capital-structure";
import { ma46Contrasts, ma46Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ma46Form } from "../src/capital-structure/capital-structure-form.ts";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { capitalStructureEn as en } from "../src/capital-structure/capital-structure-labels-en.ts";
import {
  afterTaxEbit,
  afterTaxEbitOf,
  fill,
  input,
  open,
  planTable,
  planTables,
  rowsOf,
  sampleRows,
  shown,
  type Text,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);

/** The task book's row and column names ("样例 MA-46", "页面"), word for word. */
const names: Record<"zh" | "en", { plans: string[]; item: string; rows: string[] }> = {
  zh: {
    plans: ["方案一", "方案二", "方案三"],
    item: "项目",
    rows: ["债务市场价值", "股权资本成本", "股权价值", "企业价值", "加权平均资本成本"],
  },
  en: {
    plans: ["Plan 1", "Plan 2", "Plan 3"],
    item: "Item",
    rows: [
      "Debt at market value",
      "Cost of equity",
      "Equity value",
      "Enterprise value",
      "Weighted average cost of capital",
    ],
  },
};

describe("FAMA-99 capital structure page", () => {
  it("fills the page's MA-46 with the textbook's own inputs", () => {
    expect(ma46Form).toEqual(ma46Inputs);
  });

  it("opens MA-46 from ?sample=MA-46: the tables, then drops the sample from the address", async () => {
    await open("?sample=MA-46");
    for (const name of capitalStructureFields) expect(input(name).value).toBe(ma46Inputs[name]);
    expect(planTables()).toEqual(sampleRows);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/capital-structure"));
  });

  it("shows the book's sample: plan 2 is worth 38,125,000.00 at a 9.84% cost of capital", async () => {
    await open("?sample=MA-46");
    expect(afterTaxEbit()).toBe("税后息税前利润：3,750,000.00");
    const tables = [...document.querySelectorAll(".csd-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["方案一", 5],
      ["方案二", 5],
      ["方案三", 5],
    ]);
    expect(planTables()).toEqual([
      [
        ["债务市场价值", "0.00"],
        ["股权资本成本", "10.80%"],
        ["股权价值", "34,722,222.22"],
        ["企业价值", "34,722,222.22"],
        ["加权平均资本成本", "10.80%"],
      ],
      [
        ["债务市场价值", "10,000,000.00"],
        ["股权资本成本", "11.20%"],
        ["股权价值", "28,125,000.00"],
        ["企业价值", "38,125,000.00"],
        ["加权平均资本成本", "9.84%"],
      ],
      [
        ["债务市场价值", "20,000,000.00"],
        ["股权资本成本", "13.20%"],
        ["股权价值", "17,045,454.55"],
        ["企业价值", "37,045,454.55"],
        ["加权平均资本成本", "10.12%"],
      ],
    ]);
  });

  it("heads each row with a row header and each column with a column header", async () => {
    await open("?sample=MA-46");
    const heads = [...document.querySelectorAll(".csd-table thead th")];
    expect(heads.map((cell) => cell.getAttribute("scope"))).toEqual(Array(6).fill("col"));
    for (const row of document.querySelectorAll(".csd-table tbody tr")) {
      expect(row.firstElementChild?.tagName).toBe("TH");
      expect(row.firstElementChild?.getAttribute("scope")).toBe("row");
      expect(row.querySelectorAll("td.num")).toHaveLength(1);
    }
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-46", [], t as Text);
    const { plans, item, rows } = names[language];
    expect(listed(".csd-table thead th")).toEqual(plans.flatMap((plan) => [item, plan]));
    expect(listed(".csd-results-body h4")).toEqual(plans);
    expect(listed(".csd-table tbody th")).toEqual(plans.flatMap(() => rows));
    expect(listed(".csd-group legend")).toEqual([t["csd.market"], ...plans]);
    expect(afterTaxEbit()).toBe(t["csd.afterTaxEbit"].replace("{amount}", "3,750,000.00"));
  });

  it("puts the tables, the two claims, the rounding footnote, then the seven simplifications", async () => {
    await open("?sample=MA-46");
    expect(listed(".csd-group legend")).toEqual(["公司与市场", "方案一", "方案二", "方案三"]);
    expect(document.querySelector(".csd-inputs .csd-note")?.textContent).toBe(
      zh["csd.assume.units"],
    );
    const result = [...(document.querySelector(".csd-results-body")?.children ?? [])];
    expect(result[0]?.classList.contains("csd-ebit")).toBe(true);
    expect(result.at(-1)?.querySelector("p")?.textContent).toBe(zh["csd.simplified"]);
    expect(listed(".csd-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("csd-claim"));
    expect(sentences).toHaveLength(2);
    const footnote = result.at(-2);
    expect(footnote?.textContent).toBe(zh["csd.rounding"]);
    expect(zh["csd.rounding"]).toBe(
      "各值由精确值分别舍入一次，计算不用舍入后的资本成本；论断按精确值判定：企业价值显示相同时仍可能有高低。",
    );
    const tables = result.findIndex((element) => element.classList.contains("csd-tables"));
    const order = sentences.map((claim) => result.indexOf(claim));
    expect(order.every((at) => at > tables && at < result.indexOf(footnote as Element))).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["csd.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-46", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["csd.teachingTitle"] });
      const teaching = capitalStructureTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["csd.teachingTitle"] })).toBeNull();
    },
  );

  it.each([
    ["w", ma46Contrasts.widest, "999,999,999.99", "1,000,000,999,989,999.99"],
    ["w′", ma46Contrasts.tiniest, "0.01", "0.00"],
  ] as const)("keeps extreme values whole (%s)", async (_w, contrast, ebit, value) => {
    await open();
    fill(contrast.inputs);
    expect(afterTaxEbit()).toBe(`税后息税前利润：${ebit}`);
    expect(afterTaxEbit()).toBe(afterTaxEbitOf(contrast));
    expect(planTables()).toEqual(rowsOf(contrast));
    expect(planTable("plan1")[3]).toEqual(["企业价值", value]);
  });
});

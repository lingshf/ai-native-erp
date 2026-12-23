// FAMA-91 (D1341): the working capital financing page — MA-42's deep link with the long-term
// sources and the trough and peak tables and their row names word for word (界面可读性 6), the
// units note and the two field groups before the inputs, the teaching tip, what the page
// discloses and the widest values. The label column at 390 px, theme-only colours, the shared
// calculator helpers and the English page are in -layout; the disclosure, the six fields and
// "载入教学样例 MA-42" by keyboard in -inputs. The field rules, the Tab order, the input modes
// and the keys are in -fields, the claims and the whole-set rules in -claims and -claim-list, the
// ✦ state table in -state and -state-paths and the async events in -races and -loading. As
// FAMA-89's managerial-statement-analysis.test.tsx.
import {
  workingCapitalFinancingFields,
  workingCapitalFinancingTeaching,
} from "@erp/core/contracts/working-capital-financing";
import { ma42Contrasts, ma42Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import { workingCapitalFinancingEn as en } from "../src/working-capital-financing/working-capital-financing-labels-en.ts";
import {
  fill,
  input,
  open,
  pointRowsOf,
  pointsTable,
  samplePoints,
  sampleSources,
  shown,
  sourceRowsOf,
  sourcesTable,
  type Text,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);
/** Each table's header row. */
const heads = () =>
  [...document.querySelectorAll(".wcf-table")].map((table) =>
    [...table.querySelectorAll("thead th")].map((cell) => cell.textContent),
  );
const firstColumn = (rows: readonly (readonly unknown[])[]) => rows.map(([label]) => label);

/** The task book's row and column names ("样例 MA-42", "入口、状态与键盘"), word for word. */
const names = {
  zh: {
    heads: [
      ["项目", "金额"],
      ["项目", "低谷", "高峰"],
    ],
    titles: ["长期资金来源", "营业低谷与高峰"],
    sources: ["股东权益", "长期债务", "经营性流动负债", "长期资金来源合计"],
    points: [
      "长期资产",
      "经营性流动资产",
      "资产合计",
      "减：长期资金来源",
      "临时性负债",
      "闲置资金",
      "易变现率",
    ],
  },
  en: {
    heads: [
      ["Item", "Amount"],
      ["Item", "Trough", "Peak"],
    ],
    titles: ["Long-term sources", "Trough and peak"],
    sources: [
      "Equity",
      "Long-term debt",
      "Spontaneous current liabilities",
      "Total long-term sources",
    ],
    points: [
      "Long-term assets",
      "Operating current assets",
      "Total assets",
      "Less: long-term sources",
      "Temporary debt",
      "Idle funds",
      "Long-term funding ratio",
    ],
  },
} as const;

describe("FAMA-91 working capital financing page", () => {
  it("opens MA-42 from ?sample=MA-42: two tables, then drops the sample from the address", async () => {
    await open("?sample=MA-42");
    for (const name of workingCapitalFinancingFields)
      expect(input(name).value).toBe(ma42Inputs[name]);
    expect(sourcesTable()).toEqual(sampleSources);
    expect(pointsTable()).toEqual(samplePoints);
    await vi.waitFor(() =>
      expect(window.location.hash).toBe("#/management/working-capital-financing"),
    );
  });

  it("shows the book's sample tables: sources 7,500,000.00, ratios 1.25 and 0.50", async () => {
    await open("?sample=MA-42");
    const tables = [...document.querySelectorAll(".wcf-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["长期资金来源", 4],
      ["营业低谷与高峰", 7],
    ]);
    expect(sourcesTable()).toEqual([
      ["股东权益", "4,000,000.00"],
      ["长期债务", "2,500,000.00"],
      ["经营性流动负债", "1,000,000.00"],
      ["长期资金来源合计", "7,500,000.00"],
    ]);
    // "Less: long-term sources" shows the same total at both points.
    expect(pointsTable()).toEqual([
      ["长期资产", "5,000,000.00", "5,000,000.00"],
      ["经营性流动资产", "2,000,000.00", "5,000,000.00"],
      ["资产合计", "7,000,000.00", "10,000,000.00"],
      ["减：长期资金来源", "7,500,000.00", "7,500,000.00"],
      ["临时性负债", "0.00", "2,500,000.00"],
      ["闲置资金", "500,000.00", "0.00"],
      ["易变现率", "1.25", "0.50"],
    ]);
  });

  it("contrasts show their own figures: a's trough is 1.00, c needs no peak debt, r rounds to 0.71", async () => {
    await open();
    for (const contrast of [
      ma42Contrasts.matching,
      ma42Contrasts.noPeakBorrowing,
      ma42Contrasts.roundedPeak,
    ]) {
      fill(contrast.inputs);
      expect(sourcesTable()).toEqual(sourceRowsOf(contrast));
      expect(pointsTable()).toEqual(pointRowsOf(contrast));
    }
    expect(pointsTable()[6]).toEqual(["易变现率", "1.25", "0.71"]);
    expect(pointsTable()[4]).toEqual(["临时性负债", "0.00", "1,000,000.00"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-42", [], t as Text);
    expect(heads()).toEqual(names[language].heads);
    expect(listed(".wcf-results-body h4")).toEqual(names[language].titles);
    expect(firstColumn(sourcesTable(t))).toEqual(names[language].sources);
    expect(firstColumn(pointsTable(t))).toEqual(names[language].points);
  });

  it("puts the two claims, then the rounding footnote, then the six simplifications last", async () => {
    await open("?sample=MA-42");
    expect(listed(".wcf-group legend")).toEqual(["资产", "资金来源"]);
    expect(document.querySelector(".wcf-inputs .wcf-note")?.textContent).toBe(
      zh["wcf.assume.units"],
    );
    const result = [...(document.querySelector(".wcf-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["wcf.simplified"]);
    expect(listed(".wcf-simplified li")).toHaveLength(6);
    const sentences = result.filter((element) => element.classList.contains("wcf-claim"));
    expect(sentences).toHaveLength(2);
    const footnote = result.at(-2);
    expect(footnote?.textContent).toBe("易变现率由精确值舍入；显示为 1.00 时仍按精确值判断类型。");
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(footnote as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["wcf.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-42", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["wcf.teachingTitle"] });
      const teaching = workingCapitalFinancingTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["wcf.teachingTitle"] })).toBeNull();
    },
  );

  it.each([
    ["w", ma42Contrasts.widest, () => sourcesTable()[3]?.[1]],
    ["w2", ma42Contrasts.widestDebt, () => pointsTable()[2]?.[2]],
  ] as const)(
    "keeps the widest values, 16 characters, whole (%s)",
    async (_case, contrast, widest) => {
      await open();
      fill(contrast.inputs);
      expect(sourcesTable()).toEqual(sourceRowsOf(contrast));
      expect(pointsTable()).toEqual(pointRowsOf(contrast));
      expect(widest()).toBe("2,999,999,999.97");
    },
  );
});

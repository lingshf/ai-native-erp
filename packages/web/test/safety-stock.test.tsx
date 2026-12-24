// FAMA-93 (D1348): the safety stock page — MA-43's deep link with the options and the lowest-cost
// tables and their row and column names word for word (界面可读性 6), the units note and the two
// field groups before the inputs, the tie footnote only on a tie, the teaching tip, what the page
// discloses and the widest values. The label column at 390 px, theme-only colours, the shared
// calculator helpers and the English page are in -layout; the disclosure, the thirteen fields and
// "载入教学样例 MA-43" by keyboard in -inputs. The field rules, the Tab order, the input modes and
// the keys are in -cost-fields and -level-fields, the claims and the whole-set rules in -claims
// and -claim-list, the ✦ state table in -state and -state-paths and the async events in -races
// and -loading. As FAMA-91's working-capital-financing.test.tsx.
import { safetyStockFields, safetyStockTeaching } from "@erp/core/contracts/safety-stock";
import { ma43Contrasts, ma43Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ma43Form } from "../src/safety-stock/safety-stock-form.ts";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import { safetyStockEn as en } from "../src/safety-stock/safety-stock-labels-en.ts";
import {
  fill,
  input,
  lowestRowsOf,
  lowestTable,
  notes,
  open,
  optionRowsOf,
  optionsTable,
  sampleLowest,
  sampleOptions,
  shown,
  type Text,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);
/** Each table's header row. */
const heads = () =>
  [...document.querySelectorAll(".ss-table")].map((table) =>
    [...table.querySelectorAll("thead th")].map((cell) => cell.textContent),
  );
const firstColumn = (rows: readonly (readonly unknown[])[]) => rows.map(([label]) => label);

/** The task book's row and column names ("样例 MA-43", "入口、状态与键盘"), word for word. */
const names = {
  zh: {
    heads: [
      ["保险储备", "年缺货成本", "年储存成本", "总成本"],
      ["项目", "数值"],
    ],
    titles: ["保险储备方案", "最低方案"],
    options: ["0.00", "10.00（最低）", "20.00"],
    lowest: [
      "交货期平均需求",
      "加：保险储备",
      "再订货点",
      "每次期望缺货量",
      "年缺货成本",
      "加：年储存成本",
      "总成本",
    ],
  },
  en: {
    heads: [
      ["Safety stock", "Stockout", "Carrying", "Total"],
      ["Item", "Value"],
    ],
    titles: ["Safety stock options", "Lowest-cost option"],
    options: ["0.00", "10.00 (lowest)", "20.00"],
    lowest: [
      "Mean lead-time demand",
      "Add: safety stock",
      "Reorder point",
      "Expected shortage per order",
      "Annual stockout cost",
      "Add: annual carrying cost",
      "Total cost",
    ],
  },
} as const;

describe("FAMA-93 safety stock page", () => {
  it("fills the page's MA-43 with the textbook's own inputs", () => {
    expect(ma43Form).toEqual(ma43Inputs);
  });

  it("opens MA-43 from ?sample=MA-43: two tables, then drops the sample from the address", async () => {
    await open("?sample=MA-43");
    for (const name of safetyStockFields) expect(input(name).value).toBe(ma43Inputs[name]);
    expect(optionsTable()).toEqual(sampleOptions);
    expect(lowestTable()).toEqual(sampleLowest);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/safety-stock"));
  });

  it("shows the book's sample tables: 10.00 is lowest at 54.00 and still expects 0.50 short", async () => {
    await open("?sample=MA-43");
    const tables = [...document.querySelectorAll(".ss-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["保险储备方案", 3],
      ["最低方案", 7],
    ]);
    expect(optionsTable()).toEqual([
      ["0.00", "144.00", "0.00", "144.00"],
      ["10.00（最低）", "24.00", "30.00", "54.00"],
      ["20.00", "0.00", "60.00", "60.00"],
    ]);
    expect(lowestTable()).toEqual([
      ["交货期平均需求", "100.00"],
      ["加：保险储备", "10.00"],
      ["再订货点", "110.00"],
      ["每次期望缺货量", "0.50"],
      ["年缺货成本", "24.00"],
      ["加：年储存成本", "30.00"],
      ["总成本", "54.00"],
    ]);
  });

  it("contrasts show their own figures: b holds 20, c holds none, m's mean is 101.50", async () => {
    await open();
    const { costlyStockout, cheapStockout, fractionalMean } = ma43Contrasts;
    for (const contrast of [costlyStockout, cheapStockout, fractionalMean]) {
      fill(contrast.inputs);
      expect(optionsTable()).toEqual(optionRowsOf(contrast));
      expect(lowestTable()).toEqual(lowestRowsOf(contrast));
    }
    expect(lowestTable()[0]).toEqual(["交货期平均需求", "101.50"]);
    expect(optionsTable()[1]?.[0]).toBe("8.50（最低）");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-43", [], t as Text);
    expect(heads()).toEqual(names[language].heads);
    expect(listed(".ss-results-body h4")).toEqual(names[language].titles);
    expect(firstColumn(optionsTable(t))).toEqual(names[language].options);
    expect(firstColumn(lowestTable(t))).toEqual(names[language].lowest);
  });

  it("puts the two claims, then the rounding footnote, then the seven simplifications last", async () => {
    await open("?sample=MA-43");
    expect(listed(".ss-group legend")).toEqual(["订货与成本", "交货期内需求分布"]);
    expect(document.querySelector(".ss-inputs .ss-note")?.textContent).toBe(zh["ss.assume.units"]);
    const result = [...(document.querySelector(".ss-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["ss.simplified"]);
    expect(listed(".ss-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("ss-claim"));
    expect(sentences).toHaveLength(2);
    const footnote = result.at(-2);
    expect(footnote?.textContent).toBe(zh["ss.rounding"]);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(footnote as Element)),
    ).toBe(true);
    expect(shown()).not.toContain(zh["ss.tie"]);
  });

  it("t: only on a tie the tie footnote comes first, before the rounding one", async () => {
    await open();
    fill(ma43Contrasts.tie.inputs);
    expect(optionsTable()[0]?.[0]).toBe("0.00（最低）");
    expect(notes().slice(0, 2)).toEqual([zh["ss.tie"], zh["ss.rounding"]]);
    fill(ma43Inputs);
    expect(shown()).not.toContain(zh["ss.tie"]);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["ss.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-43", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["ss.teachingTitle"] });
      const teaching = safetyStockTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["ss.teachingTitle"] })).toBeNull();
    },
  );

  it("keeps the widest values whole (w)", async () => {
    const { widest } = ma43Contrasts;
    await open();
    fill(widest.inputs);
    expect(optionsTable()).toEqual(optionRowsOf(widest));
    expect(lowestTable()).toEqual(lowestRowsOf(widest));
    expect(optionsTable()[0]?.[1]).toBe("24,999,972,250,002,775.00");
    expect(lowestTable().at(-1)?.[1]).toBe("4,999,999,450,000.01");
  });
});

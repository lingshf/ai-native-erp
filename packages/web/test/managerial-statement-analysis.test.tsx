// FAMA-89 (D1337): the managerial statement analysis page — MA-41's deep link with the managerial
// statements, the improved DuPont analysis and the chain substitution and their row names word for
// word (界面可读性 6), the units note and the two year groups before the inputs, the teaching tip,
// what the page discloses and "载入教学样例 MA-41" by keyboard. The label column at 390 px,
// theme-only colours, the shared calculator helpers and the English page are in -layout. The
// field rules, the Tab order, the input modes and the keys are in -fields, the claims and the
// whole-set rules in -claims and -claim-list, the ✦ state table in -state and -state-paths and the
// async events in -races and -loading.
import {
  managerialStatementAnalysisFields,
  managerialStatementAnalysisTeaching,
} from "@erp/core/contracts/managerial-statement-analysis";
import { ma41Contrasts, ma41Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { managerialStatementAnalysisEn as en } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import {
  dupont,
  dupontRowsOf,
  fill,
  input,
  open,
  sampleDupont,
  sampleSubstitution,
  sampleSummary,
  shown,
  substitution,
  substitutionRowsOf,
  summary,
  type Text,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const listed = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent);
/** Each table's header row. */
const heads = () =>
  [...document.querySelectorAll(".msa-table")].map((table) =>
    [...table.querySelectorAll("thead th")].map((cell) => cell.textContent),
  );
const firstColumn = (rows: readonly (readonly unknown[])[]) => rows.map(([label]) => label);

/** The task book's row and column names ("样例 MA-41", "入口、状态与键盘"), word for word. */
const names = {
  zh: {
    heads: [
      ["项目", "上年", "本年"],
      ["项目", "上年", "本年"],
      ["步骤", "权益净利率（%）", "影响（百分点）"],
    ],
    titles: ["管理用报表摘要", "改进的杜邦分析", "连环替代"],
    summary: [
      "净经营资产",
      "减：净负债",
      "股东权益",
      "税后经营净利润",
      "减：税后利息费用",
      "净利润",
    ],
    dupont: [
      "税后经营净利率（%）",
      "净经营资产周转次数",
      "净经营资产净利率（%）",
      "税后利息率（%）",
      "经营差异率（%）",
      "净财务杠杆",
      "杠杆贡献率（%）",
      "权益净利率（%）",
    ],
    substitution: [
      "上年权益净利率",
      "替换净经营资产净利率",
      "替换税后利息率",
      "替换净财务杠杆",
      "合计：权益净利率变动",
    ],
  },
  en: {
    heads: [
      ["Item", "Prior year", "This year"],
      ["Item", "Prior year", "This year"],
      ["Step", "ROE (%)", "Effect (points)"],
    ],
    titles: ["Managerial statements", "Improved DuPont analysis", "Chain substitution"],
    summary: [
      "Net operating assets",
      "Less: net debt",
      "Equity",
      "After-tax operating profit",
      "Less: after-tax interest",
      "Net profit",
    ],
    dupont: [
      "After-tax operating margin (%)",
      "NOA turnover",
      "Return on NOA (%)",
      "After-tax interest rate (%)",
      "Operating spread (%)",
      "Net financial leverage",
      "Leverage contribution (%)",
      "Return on equity (%)",
    ],
    substitution: [
      "Prior-year ROE",
      "Swap in return on NOA",
      "Swap in interest rate",
      "Swap in leverage",
      "Total: change in ROE",
    ],
  },
} as const;

describe("FAMA-89 managerial statement analysis page", () => {
  it("opens MA-41 from ?sample=MA-41: three tables, then drops the sample from the address", async () => {
    await open("?sample=MA-41");
    for (const name of managerialStatementAnalysisFields)
      expect(input(name).value).toBe(ma41Inputs[name]);
    expect(summary()).toEqual(sampleSummary);
    expect(dupont()).toEqual(sampleDupont);
    expect(substitution()).toEqual(sampleSubstitution);
    await vi.waitFor(() =>
      expect(window.location.hash).toBe("#/management/managerial-statement-analysis"),
    );
  });

  it("shows the book's sample figures: ROE 19.60, effects -1.50, -0.50 and 2.10, empty cells blank", async () => {
    await open("?sample=MA-41");
    const tables = [...document.querySelectorAll(".msa-table")].map((table) => [
      table.getAttribute("aria-label"),
      table.querySelectorAll("tbody tr").length,
    ]);
    expect(tables).toEqual([
      ["管理用报表摘要", 6],
      ["改进的杜邦分析", 8],
      ["连环替代", 5],
    ]);
    expect(summary()[1]).toEqual(["减：净负债", "800,000.00", "1,200,000.00"]);
    expect(summary()[5]).toEqual(["净利润", "312,000.00", "294,000.00"]);
    expect(dupont()[5]).toEqual(["净财务杠杆", "0.50", "0.80"]);
    expect(dupont()[7]).toEqual(["权益净利率（%）", "19.50", "19.60"]);
    // D1337: a negative shows only its ASCII sign; the first effect and the total's ROE are empty.
    expect(substitution()).toEqual([
      ["上年权益净利率", "19.50", ""],
      ["替换净经营资产净利率", "18.00", "-1.50"],
      ["替换税后利息率", "17.50", "-0.50"],
      ["替换净财务杠杆", "19.60", "2.10"],
      ["合计：权益净利率变动", "", "0.10"],
    ]);
  });

  it("contrasts show their own figures: c ties at 18.00, h's spread is 0.00, d is 3.40", async () => {
    await open();
    for (const contrast of [
      ma41Contrasts.tied,
      ma41Contrasts.zeroSpread,
      ma41Contrasts.negativeOperating,
    ]) {
      fill(contrast.inputs);
      expect(dupont()).toEqual(dupontRowsOf(contrast));
      expect(substitution()).toEqual(substitutionRowsOf(contrast));
    }
    expect(dupont()[7]?.[2]).toBe("3.40");
    expect(dupont()[4]?.[2]).toBe("-2.00");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("names every row and column in %s as the task book does", async (language, t) => {
    await open("?sample=MA-41", [], t as Text);
    expect(heads()).toEqual(names[language].heads);
    expect(listed(".msa-results-body h4")).toEqual(names[language].titles);
    expect(firstColumn(summary(t))).toEqual(names[language].summary);
    expect(firstColumn(dupont(t))).toEqual(names[language].dupont);
    expect(firstColumn(substitution(t))).toEqual(names[language].substitution);
  });

  it("puts the claims, then the rounding footnote, then the seven simplifications last", async () => {
    await open("?sample=MA-41");
    expect(listed(".msa-year legend")).toEqual(["上年", "本年"]);
    expect(document.querySelector(".msa-inputs .msa-note")?.textContent).toBe(
      zh["msa.assume.units"],
    );
    const result = [...(document.querySelector(".msa-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.querySelector("p")?.textContent).toBe(zh["msa.simplified"]);
    expect(listed(".msa-simplified li")).toHaveLength(7);
    const sentences = result.filter((element) => element.classList.contains("msa-claim"));
    expect(sentences).toHaveLength(3);
    const footnote = result.at(-2);
    expect(footnote?.textContent).toBe(
      "各值由精确值分别舍入，表中各项相加或相乘可能与显示的合计或结果相差 0.01。",
    );
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(footnote as Element)),
    ).toBe(true);
  });

  it("says it only calculates in the browser and posts nothing", async () => {
    await open();
    expect(document.body.textContent).toContain(zh["msa.noJournal"]);
  });

  it.each([
    ["zh", zh, ""],
    ["en", en, " "],
  ] as const)(
    "shows the teaching sentences in %s only in the tip, only with teaching on",
    async (language, t, gap) => {
      await open("?sample=MA-41", [], t as Text, undefined, true);
      const tip = screen.getByRole("complementary", { name: t["msa.teachingTitle"] });
      const teaching = managerialStatementAnalysisTeaching(language);
      expect(tip.querySelector("p")?.textContent).toBe(teaching.join(gap));
      for (const sentence of teaching) expect(shown()).not.toContain(sentence);
      cleanup();
      await open("", [], t as Text);
      expect(screen.queryByRole("complementary", { name: t["msa.teachingTitle"] })).toBeNull();
    },
  );

  it("keeps the widest values, 15 characters, whole (w)", async () => {
    const { widest } = ma41Contrasts;
    await open();
    fill(widest.inputs);
    expect(dupont()).toEqual(dupontRowsOf(widest));
    expect(substitution()).toEqual(substitutionRowsOf(widest));
    expect(summary()[0]?.[2]).toBe("999,999,999.09");
    expect(substitution()[4]?.[2]).toBe("-1,020,000.00");
  });
});

// FAMA-38 (D1086 AC3): the depreciation methods page (FA-20), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone. Representative values only: every cell is
// asserted once, in core/test/application/fixed-asset-depreciation.test.ts. One test per row of
// the task's state-transition table.
import { calculateFixedAssetDepreciation } from "@erp/core/contracts/fixed-asset-depreciation";
import {
  fa20Contrasts as cases,
  fa20FixedAssetDepreciation as fa20,
  fa20Widest,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { fixedAssetDepreciationEn as en } from "../src/fixed-assets/fixed-asset-depreciation-labels-en.ts";
import { fa20Inputs } from "../src/fixed-assets/use-fixed-asset-depreciation.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  comparisonTable,
  explain,
  fill,
  rows,
  summary,
  table,
} from "./fixed-asset-depreciation-support.ts";

beforeEach(() => at("?sample=FA-20"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const alertText = () => screen.getByRole("alert").textContent;
const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });

async function open(language: "zh" | "en" = "zh", teaching = false, theme = "red") {
  const fetcher = serve();
  prefer(language, teaching, theme as "red" | "green");
  render(<App />);
  await comparisonTable(language === "zh" ? zh : en);
  return fetcher;
}

async function showAnswer() {
  fireEvent.click(explain(zh));
  fireEvent.click(await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` }));
  await vi.waitFor(() => expect(panel()?.textContent).toContain("演示解读：MA-1"));
}

describe("depreciation page: results (FAMA-38)", () => {
  it("keeps the page's FA-20 sample equal to the textbook's", () => {
    expect(fa20Inputs).toEqual(fa20.inputs);
  });

  it("opens ?sample=FA-20 with the comparison, the detail and the entry, reading nothing", async () => {
    const fetcher = await open("zh", true, "red");
    // The page has its own "资产" group; the sidebar's is inside the navigation landmark.
    const group = within(screen.getByRole("navigation", { name: "工作区导航" })).getByRole(
      "group",
      {
        name: "资产",
      },
    );
    expect(within(group).getByRole("link", { name: "固定资产折旧方法" }).getAttribute("href")).toBe(
      "#/fixed-asset-depreciation",
    );
    expect(summary(zh["depreciation.measure.depreciableAmount"])).toBe("96,000.00");
    expect(summary(zh["depreciation.measure.switchYear"])).toBe("第 4 年起改为平均摊销");
    const comparison = rows(table(zh, "comparisonTable"));
    expect(comparison[0]).toEqual(["1", "19,200.00", "40,000.00", "32,000.00"]);
    expect(comparison.at(-1)).toEqual(["合计", "96,000.00", "96,000.00", "96,000.00"]);
    const detail = rows(table(zh, "detailTable", "doubleDeclining"));
    expect(detail.map(([year]) => year)).toEqual(["1", "2", "3", "4改为平均摊销", "5"]);
    expect(detail[3]?.slice(1)).toEqual(["21,600.00", "8,800.00", "87,200.00", "12,800.00"]);
    expect(rows(table(zh, "entryTable"))).toEqual([
      ["管理费用", "40,000.00", ""],
      ["累计折旧", "", "40,000.00"],
    ]);
    for (const key of ["description", "noJournal", "teachingSummary", "teachingFormulas"] as const)
      expect(screen.getByText(zh[`depreciation.${key}`])).toBeTruthy();
    for (const labels of [zh, en])
      for (const key of ["teachingSummary", "teachingFormulas"] as const)
        expect(labels[`depreciation.${key}`]).not.toMatch(/会跳升|\bjumps\b/u);
    expect(screen.getByText(/不扣净残值/u, { selector: ".depreciation-frame > p" })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/发送/u);
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/fixed-asset-depreciation"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = await open("en", false, "green");
    expect(summary(en["depreciation.measure.depreciableAmount"])).toBe("96,000.00");
    expect(screen.queryByRole("heading", { name: en["depreciation.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    const told = interpretLabels.en.scopes.fixedAssetDepreciation.summary;
    expect(await screen.findByText(told)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "fixedAssetDepreciation", inputs: fa20.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("states straight line's running-total rounding, never an unconditional equal split (case 1)", async () => {
    await open();
    fill(zh, cases.rounding.inputs);
    fill(zh, { method: "straightLine" });
    const detail = rows(table(zh, "detailTable", "straightLine"));
    expect(detail.map((row) => row[2])).toEqual(["333.33", "333.34", "333.33"]);
    expect(screen.getByText(/累计取整/u, { selector: ".depreciation-frame > p" })).toBeTruthy();
    expect(summary(zh["depreciation.measure.switchYear"])).toBeUndefined();
  });

  it("shows case 7's last two double-declining years above year 1", async () => {
    await open();
    fill(zh, fa20Widest.inputs);
    const detail = rows(table(zh, "detailTable", "doubleDeclining"));
    expect(detail).toHaveLength(50);
    expect(detail[0]?.[2]).toBe("40,000,000.00");
    expect(detail.slice(48).map((row) => row[2])).toEqual(["70,467,552.91", "70,467,552.91"]);
    expect(rows(table(zh, "comparisonTable")).at(-1)?.[1]).toBe("999,999,999.99");
  });

  it("computes every field at its limit within 50 ms", () => {
    calculateFixedAssetDepreciation(fa20Widest.inputs);
    const started = performance.now();
    const result = calculateFixedAssetDepreciation(fa20Widest.inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "ok" && result.schedules.sumOfYears).toHaveLength(50);
  });
});

describe("depreciation page: state transitions (FAMA-38)", () => {
  it("sample → straight line: the detail switches, ✦ stays, the old answer is cleared", async () => {
    await open();
    await showAnswer();
    fill(zh, { method: "straightLine" });
    expect(panel()).toBeNull();
    expect(table(zh, "detailTable", "doubleDeclining")).toBeNull();
    const detail = rows(table(zh, "detailTable", "straightLine"));
    expect(detail.map((row) => row[2])).toEqual(Array(5).fill("19,200.00"));
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
  });

  it("ok → residual 100,000.00: 'must be less than the cost', ✦ blocked with a reason", async () => {
    await open();
    fill(zh, { residualValue: "100000.00" });
    expect(alertText()).toBe("必须小于原值。");
    expect(table(zh, "comparisonTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("depreciation-blocked")?.textContent).toBe(
      `${zh["depreciation.fixFields"]} ${zh["depreciation.explainBlocked"]}`,
    );
  });

  it("field issue → residual 4,000.00: ok again, no alert", async () => {
    await open();
    fill(zh, { residualValue: "100000.00" });
    fill(zh, { residualValue: "4000.00" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(summary(zh["depreciation.measure.depreciableAmount"])).toBe("96,000.00");
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
  });

  it("ok → residual 30,000.00: year 3 marked as reaching the residual value (case 4)", async () => {
    await open();
    fill(zh, { residualValue: cases.capped.inputs.residualValue });
    const detail = rows(table(zh, "detailTable", "doubleDeclining"));
    expect(detail.map(([year]) => year)).toEqual(["1", "2", "3已至净残值", "4改为平均摊销", "5"]);
    expect(detail.slice(2).map((row) => row[2])).toEqual(["6,000.00", "0.00", "0.00"]);
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
  });

  it("straight line → 0.01 / 0 / 3: year 1 is 0, a sentence and no empty entry (case 8)", async () => {
    await open();
    fill(zh, { method: "straightLine" });
    fill(zh, cases.cent.inputs);
    expect(screen.getByText(zh["depreciation.noEntry"])).toBeTruthy();
    expect(table(zh, "entryTable")).toBeNull();
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
  });

  it("answer shown → any input changed: the old answer is cleared", async () => {
    await open();
    await showAnswer();
    fill(zh, { usefulLifeYears: "6" });
    expect(panel()).toBeNull();
    expect(screen.queryByText("演示解读：MA-1")).toBeNull();
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
  });
});

describe("depreciation page: labels (FAMA-38)", () => {
  it("has the same keys in both languages and a disclosure naming what is sent", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const { summary: told, detail } = interpretLabels.zh.scopes.fixedAssetDepreciation;
    expect(told).toContain("发送你填的四项输入");
    expect(detail).toContain("不发送完整逐年表");
    expect(`${told}${detail}`).not.toMatch(/不发送?原值|不发送?(预计)?净残值|不发送?(使用)?年限/u);
    expect(interpretLabels.en.scopes.fixedAssetDepreciation.detail).toBeTruthy();
    // FAMA-40 (D1091): units of production sends its three units and the period's figures.
    expect(told).toContain("工作量法另加三项工作量");
    for (const sent of [
      "预计总工作量",
      "以前各期累计工作量",
      "本期工作量",
      "单位工作量折旧额",
      "本期分录",
    ])
      expect(detail).toContain(sent);
    expect(interpretLabels.en.scopes.fixedAssetDepreciation.summary).toContain("three units");
  });
});

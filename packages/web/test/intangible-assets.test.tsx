// FAMA-43 (D1129): the intangible assets page — FA-22's deep link and its two tables, cases 3 and
// 7, what the page discloses and the field rules (case 10). The ✦ state table is in the -state
// file, the async events in -races and the panel's first load in -loading.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { intangibleAssetsEn as en } from "../src/intangible/intangible-assets-labels-en.ts";
import { intangibleAssetsZh as zh } from "../src/intangible/intangible-assets-labels.ts";
import {
  field,
  input,
  issueOf,
  open,
  schedule,
  shownText,
  spending,
  type Text,
  tick,
  type,
} from "./intangible-assets-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The cells of the row headed `name` in `table`. */
function cells(table: HTMLElement | null, name: string) {
  const row = within(table as HTMLElement).getByRole("row", { name: new RegExp(`^${name}`, "u") });
  return within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
}

describe("FAMA-43 intangible assets page", () => {
  it("opens FA-22 from ?sample=FA-22 with where the spending goes and the schedule", async () => {
    await open("?sample=FA-22");
    expect(input("name").value).toBe("新型电池管理软件");
    expect(cells(spending(), zh["intangible.row.expensed"])).toEqual(["500,000.00"]);
    expect(cells(spending(), zh["intangible.row.capitalised"])).toEqual(["1,200,000.00"]);
    expect(cells(spending(), zh["intangible.row.firstYear"])).toEqual(["590,000.00"]);
    expect(cells(schedule(), "第 1 年")).toEqual(["9", "90,000.00", "—", "1,110,000.00"]);
    expect(cells(schedule(), "第 3 年")).toEqual(["12", "120,000.00", "70,000.00", "800,000.00"]);
    expect(cells(schedule(), "第 4 年")).toEqual(["12", "110,344.83", "—", "689,655.17"]);
    expect(cells(schedule(), "第 11 年")).toEqual(["3", "27,586.20", "—", "0.00"]);
    expect(cells(schedule(), zh["intangible.total"])).toEqual([
      "120",
      "1,130,000.00",
      "70,000.00",
      "",
    ]);
    expect(shownText()).toContain("减值 70,000.00");
    expect(shownText()).toContain("第 4 年起按可收回金额在剩余月份重新摊销");
    await vi.waitFor(() => expect(window.location.hash).toBe("#/intangible-assets"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-22", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.intangibleAsset;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["intangible.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["intangible.privacy"])).toBeTruthy();
  });

  it("case 3: no capitalised spending forms no asset and shows no schedule", async () => {
    await open("?sample=FA-22");
    fireEvent.click(tick());
    type(input("developmentCapitalised"), "0");
    expect(cells(spending(), zh["intangible.row.expensed"])).toEqual(["500,000.00"]);
    expect(shownText()).toContain(zh["intangible.noAsset"]);
    expect(schedule()).toBeNull();
  });

  it("case 7: a loss in year 1 re-amortises from year 2 and stays in year 1's expense", async () => {
    await open("?sample=FA-22");
    type(input("testYear"), "1");
    type(input("recoverable"), "1000000");
    expect(cells(spending(), zh["intangible.row.firstYear"])).toEqual(["700,000.00"]);
    expect(cells(schedule(), "第 2 年")).toEqual(["12", "108,108.11", "—", "891,891.89"]);
    expect(cells(schedule(), "第 10 年")).toEqual(["12", "108,108.10", "—", "27,027.02"]);
  });

  it("case 10: each wrong field says why and no old result stays", async () => {
    await open("?sample=FA-22");
    type(input("startMonth"), "13");
    expect(issueOf(input("startMonth"))).toBe("请输入 1–12 的整数。");
    expect(spending()).toBeNull();
    type(input("startMonth"), "4");
    type(input("testYear"), "11");
    expect(issueOf(input("testYear"))).toBe(zh["intangible.issue.impairment_year_out_of_range"]);
    expect(schedule()).toBeNull();
    type(input("lifeYears"), "0");
    expect(issueOf(input("lifeYears"))).toBe("请输入 1–50 的整数。");
    type(input("lifeYears"), "10");
    type(input("testYear"), "3");
    type(input("developmentCapitalised"), "0");
    expect(issueOf(tick())).toBe(zh["intangible.issue.impairment_without_asset"]);
    expect(spending()).toBeNull();
  });

  it("an amount over 999,999,999.99 is too large; an empty one is required but not shown", async () => {
    await open("?sample=FA-22");
    type(input("research"), "1000000000");
    expect(issueOf(input("research"))).toBe("不能超过 999,999,999.99。");
    type(input("research"), "");
    expect(input("research").getAttribute("aria-invalid")).toBeNull();
    expect(spending()).toBeNull();
    expect(screen.getAllByText(zh["intangible.incomplete"]).length).toBeGreaterThan(0);
  });

  it("an unticked test hides its year and amount and leaves them out of the checks", async () => {
    await open("?sample=FA-22");
    type(input("testYear"), "99");
    fireEvent.click(tick());
    expect(field("testYear")).toBeNull();
    expect(field("recoverable")).toBeNull();
    expect(cells(spending(), zh["intangible.row.firstYear"])).toEqual(["590,000.00"]);
    expect(cells(schedule(), "第 3 年")).toEqual(["12", "120,000.00", "—", "870,000.00"]);
  });

  it("loads FA-22 with its button into an empty form", async () => {
    await open();
    expect(spending()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: zh["intangible.sample"] }));
    expect(input("research").value).toBe("300000.00");
    expect(cells(spending(), zh["intangible.row.firstYear"])).toEqual(["590,000.00"]);
  });

  it("speaks English with the English name and the same figures", async () => {
    await open("?sample=FA-22", [], en);
    expect(input("name").value).toBe("Battery management software");
    expect(screen.getByRole("heading", { name: en["intangible.results"] })).toBeTruthy();
    const table = screen.getByRole("table", { name: en["intangible.schedule"] });
    expect(cells(table, "Year 3")).toEqual(["12", "120,000.00", "70,000.00", "800,000.00"]);
  });
});

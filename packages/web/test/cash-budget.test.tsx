// FAMA-47 (D1136): the cash budget page — MA-19's deep link with the quarterly budget, each loan
// repaid and the identities, what the page discloses, the field rules and the year-end loans. The
// ✦ state table is in the -state file, the async events in -races and the panel's first load in
// -loading.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { cashBudgetEn as en } from "../src/management/cash-budget-labels-en.ts";
import { cashBudgetZh as zh } from "../src/management/cash-budget-labels.ts";
import { budget, field, open, shownText, type Text, type } from "./cash-budget-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The cells of the budget row named `name`: four quarters, then the year. */
const row = (name: string) => {
  const rows = within(budget() as HTMLElement).getAllByRole("row");
  const found = rows.find((each) => each.querySelector("th")?.textContent === name);
  return Array.from(found?.querySelectorAll("td") ?? [], (cell) => cell.textContent);
};
const yearEnd = () => document.querySelector(".cash-year-end")?.textContent ?? "";
const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;

describe("FAMA-47 cash budget page", () => {
  it("opens MA-19 from ?sample=MA-19 with the quarterly budget, then drops the parameter", async () => {
    await open("?sample=MA-19");
    expect(field("sales", 1).value).toBe("600000.00");
    expect(row(zh["cash.row.beforeFinancing"])).toEqual([
      "70,000.00",
      "−110,000.00",
      "155,000.00",
      "152,800.00",
      "—",
    ]);
    expect(row(zh["cash.row.borrowed"])).toEqual([
      "0.00",
      "150,000.00",
      "0.00",
      "0.00",
      "150,000.00",
    ]);
    expect(row(zh["cash.row.repaid"])).toEqual([
      "0.00",
      "0.00",
      "110,000.00",
      "40,000.00",
      "150,000.00",
    ]);
    expect(row(zh["cash.row.interest"])).toEqual([
      "0.00",
      "0.00",
      "2,200.00",
      "1,200.00",
      "3,400.00",
    ]);
    expect(row(zh["cash.row.ending"])).toEqual([
      "70,000.00",
      "40,000.00",
      "42,800.00",
      "111,600.00",
      "111,600.00",
    ]);
    const negative = [...document.querySelectorAll(".cash-negative")].map(
      (cell) => cell.textContent,
    );
    expect(negative).toEqual(["−110,000.00"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/cash-budget"));
  });

  it("lists each repayment, the year-end balances and the three identities", async () => {
    await open("?sample=MA-19");
    expect(shownText()).toContain("第 3 季还第 2 季借款 110,000.00，利息 2,200.00（2 个季度）");
    expect(shownText()).toContain("第 4 季还第 2 季借款 40,000.00，利息 1,200.00（3 个季度）");
    expect(yearEnd()).toContain("280,000.00");
    expect(yearEnd()).toContain("175,000.00");
    expect(screen.getByText(zh["cash.noOutstanding"])).toBeTruthy();
    expect(shownText()).toContain(
      "期末现金 111,600.00 = 期初现金 50,000.00 + 收现 2,040,000.00 − 支出 1,975,000.00 + 借款 150,000.00 − 还本 150,000.00 − 付息 3,400.00",
    );
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-19", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.cashBudget;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["cash.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["cash.privacy"])).toBeTruthy();
  });

  it("case 3: no capital spending means no borrowing or repayment at all", async () => {
    await open("?sample=MA-19");
    type(field("capitalSpending", 1), "0");
    expect(row(zh["cash.row.borrowed"])).toEqual(["0.00", "0.00", "0.00", "0.00", "0.00"]);
    expect(row(zh["cash.row.ending"]).slice(0, 4)).toEqual([
      "70,000.00",
      "190,000.00",
      "305,000.00",
      "415,000.00",
    ]);
    expect(screen.getByText(zh["cash.noRepayment"])).toBeTruthy();
    expect(screen.getByText(zh["cash.noLoan"])).toBeTruthy();
    expect(screen.queryByText(zh["cash.noOutstanding"])).toBeNull();
  });

  it("case 4: a loan still owed shows its principal and accrued interest at year end", async () => {
    await open("?sample=MA-19");
    type(field("capitalSpending", 1), "600000");
    expect(row(zh["cash.row.ending"])[3]).toBe("49,800.00");
    expect(yearEnd()).toContain(`${zh["cash.outstanding"].replace("{n}", "2")}240,000.00`);
    expect(yearEnd()).toContain(`${zh["cash.accrued"]}7,200.00`);
    expect(screen.queryByText(zh["cash.noOutstanding"])).toBeNull();
    expect(screen.queryByText(zh["cash.noLoan"])).toBeNull();
  });

  it("case 10: each field names its own problem and no stale result stays", async () => {
    await open("?sample=MA-19");
    type(field("borrowUnit"), "0");
    type(field("interestRate"), "100.001");
    type(field("collectRate"), "");
    type(field("dividends", 2), "1000000000.00");
    expect(issueOf(field("borrowUnit"))).toBe(zh["cash.issue.out_of_range.borrowUnit"]);
    expect(issueOf(field("interestRate"))).toBe(zh["cash.issue.out_of_range.rate"]);
    expect(field("collectRate").getAttribute("aria-invalid")).toBeNull();
    expect(issueOf(field("dividends", 2))).toBe(zh["cash.issue.too_large"]);
    expect(budget()).toBeNull();
    expect(screen.getByText(zh["cash.fixFields"])).toBeTruthy();
  });

  it("a sale with three decimals is invalid; a negative expense is out of range", async () => {
    await open("?sample=MA-19");
    type(field("sales", 0), "400000.001");
    expect(issueOf(field("sales", 0))).toBe(zh["cash.issue.invalid"]);
    type(field("otherExpenses", 3), "-1");
    expect(issueOf(field("otherExpenses", 3))).toBe(zh["cash.issue.out_of_range.amount"]);
  });

  it("starts empty without the link and loads MA-19 from its button", async () => {
    await open();
    expect(budget()).toBeNull();
    expect(screen.getByText(zh["cash.incomplete"])).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: zh["cash.sample"] }));
    await vi.waitFor(() => expect(budget()).not.toBeNull());
    expect(row(zh["cash.row.ending"])[4]).toBe("111,600.00");
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-19", [], en);
    expect(screen.getByRole("heading", { name: en["cash.results"] })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Sales Q2" })).toBeTruthy();
    expect(row(en["cash.row.ending"])[4]).toBe("111,600.00");
    expect(shownText()).toContain(
      "Q3 repays 110,000.00 of the Q2 loan with interest 2,200.00 (2 quarters)",
    );
  });
});

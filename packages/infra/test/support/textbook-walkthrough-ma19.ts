// FAMA-47 (D1136 AC7, AC8) MA-19, the quarterly cash budget step of the management-accounting walk
// (en, green), by keyboard alone: "Open MA-19" in the companies list opens by Tab and Enter and
// fills the sample; Tab reaches the 25 inputs and "Load teaching sample MA-19"; the budget's year
// column shows interest 3,400.00 and ending cash 111,600.00. The page has no state-changing control
// (rule 24), so the walk leaves the default state twice by typing: case 4 (a loan still owed at
// year end) and case 3 (no borrowing at all), each time with the Tab order and ✦ unchanged, then
// reloads MA-19. ✦ opened by Enter quotes the loan, its repayments and the ending cash without
// covering the budget (PANEL-01); Esc returns focus to ✦. At 390 px, in English and in Chinese,
// case 9's widest amounts scroll inside their table only, nothing overflows and no amount or header
// word is broken across lines (S59 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expect } from "vitest";
import { ma19CashBudget, ma19Limits } from "@erp/core/textbook";
import { cashBudgetEn as en } from "../../../web/src/management/cash-budget-labels-en.ts";
import { cashBudgetZh as zh } from "../../../web/src/management/cash-budget-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { quarters, totals, endingCash } = ma19CashBudget.expected;
const budget = (page: Page) => page.getByRole("table", { name: en["cash.results"], exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const explain = (page: Page) => button(page, en["cash.explain"]);

/** The row of `table` whose row header reads exactly `name`. */
const rowOf = (table: Locator, name: string) =>
  table
    .getByRole("row")
    .filter({ has: table.page().getByRole("rowheader", { name, exact: true }) });

/**
 * Waits until the budget row headed `name` reads `cells` (four quarters, then the year): the page
 * recalculates on the server after an edit, so the first read may still be the previous result.
 */
async function expectRow(page: Page, name: string, cells: string[]) {
  const read = () => rowOf(budget(page), name).getByRole("cell").allTextContents();
  await expect.poll(read, { message: `MA-19: ${name}`, timeout: 10_000 }).toEqual(cells);
}

/** MA-19's budget: interest 0 / 0 / 2,200 / 1,200 (3,400.00) and ending cash 111,600.00. */
async function expectFigures(page: Page) {
  const interest = [...quarters.map((quarter) => quarter.interest), totals.interest];
  await expectRow(page, en["cash.row.interest"], interest.map(money));
  const ending = [...quarters.map((quarter) => quarter.ending), endingCash];
  await expectRow(page, en["cash.row.ending"], ending.map(money));
}

/**
 * Tab alone reaches every input and the button in page order; the ids reached are returned so a
 * changed state can be compared with the default one.
 */
async function tabOrder(page: Page) {
  const controls = page.locator(".cash-inputs :is(input, button):not([disabled])");
  const reached: string[] = [];
  for (const control of await controls.all()) {
    await tabTo(page, control);
    reached.push(await control.evaluate((element) => element.id || element.textContent || ""));
  }
  return reached;
}

/** Tab to one quarter's capital spending and type over it, by keyboard only. */
async function typeQ2Capital(page: Page, value: string) {
  const input = page.locator("#cash-capitalSpending-1");
  await tabTo(page, input);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(value);
  assert.equal(await input.inputValue(), value, "MA-19: Q2 capital spending typed");
}

/**
 * Rule 24 by keyboard: case 4 shows the loan owed at year end, case 3 borrows nothing; the Tab
 * order and ✦ stay as in the default state, and Enter on "Load teaching sample MA-19" brings the
 * sample back.
 */
async function leaveDefaultTwice(page: Page, order: string[]) {
  const yearEnd = page.getByRole("table", { name: en["cash.yearEnd"], exact: true });
  const owed = rowOf(yearEnd, en["cash.outstanding"].replace("{n}", "2"));
  const zeros = Array.from({ length: 5 }, () => money("0"));
  const states = [
    ["case 4", "600000", () => visible(owed)],
    ["case 3", "0", () => expectNoLoan(page, zeros)],
  ] as const;
  for (const [name, value, expectShown] of states) {
    await typeQ2Capital(page, value);
    await expectShown();
    assert.deepEqual(await tabOrder(page), order, `MA-19 ${name}: the Tab order is unchanged`);
    assert.ok(await explain(page).isEnabled(), `MA-19 ${name}: ✦ usable`);
    await activate(page, button(page, en["cash.sample"]));
    await expectFigures(page);
  }
}

/** Case 3: rule 24's "no borrowing" state has neither a loan nor a repayment in any quarter. */
async function expectNoLoan(page: Page, zeros: string[]) {
  await expectRow(page, en["cash.row.borrowed"], zeros);
  await expectRow(page, en["cash.row.repaid"], zeros);
}

/** Case 9's inputs typed into the form (its largest amounts), for the narrow check. */
async function fillLargest(page: Page) {
  for (const [field, value] of Object.entries(ma19Limits.largest.inputs)) {
    const values = typeof value === "string" ? [value] : value;
    for (const [k, each] of values.entries()) {
      const id = typeof value === "string" ? `cash-${field}` : `cash-${field}-${k}`;
      await page.locator(`#${id}`).fill(each);
    }
  }
}

/** At 390 px in the page's current language with case 9: scroll inside, no break, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fillLargest(page);
    await expectTableContained(page, page.locator(".cash-table").first(), `MA-19 ${language}`);
    const layout = await brokenWords(page, ".cash-table");
    assert.equal(layout.tables, 2, `MA-19 ${language}: the budget and the year-end balances`);
    assert.deepEqual(layout.broken, [], `MA-19 ${language}: words kept on one line`);
    await expectNoOverflow(page, `MA-19 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["cash.title"];
  await visible(page.getByRole("heading", { name: title, exact: true }));
}

/**
 * With the panel open: the budget's frame ends at the panel and, scrolled to its far right, no
 * amount is under it (the table may scroll inside its frame when the panel takes the width).
 */
const keepsBudgetClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: budget(page) });
  await expectFrameClear(frame, panel, { name: "MA-19 budget" });
  await expectNoOverflow(page, "MA-19");
};

/**
 * Opens MA-19 from the sample list at `list` by Tab and Enter, Tabs through every control, leaves
 * the default state twice, then ✦ by keyboard (Esc returns focus), then 390 px in en and zh.
 */
export async function walkMa19(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-19`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/cash-budget"));
  await expectFigures(page);
  const order = await tabOrder(page);
  assert.equal(order.length, 26, "MA-19: 25 inputs and Load teaching sample MA-19");
  await leaveDefaultTwice(page, order);
  const [, q2, q3, q4] = quarters;
  const quotes = [q2?.borrowed, q3?.interest, q4?.interest, endingCash].map((v) => v ?? "");
  const clear = keepsBudgetClear(page);
  await interpretStatements(page, writes, "MA-19", quotes, en["cash.explain"], clear, "en");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}

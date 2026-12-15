// FAMA-49 (D1142 AC) MA-20, the economic order quantity step of the management-accounting walk (en,
// green), by keyboard alone: "Open MA-20" in the companies list opens by Tab and Enter and fills
// the sample; Tab reaches the 7 inputs and "Load teaching sample MA-20"; the cost table shows
// 2,520.00 at Q 600 beside 2,720.00 at 400 and the reorder point is 80. Rules 24 and 26: clearing
// Qu by keyboard drops the custom column, typing it back brings it back, the Tab order and ✦
// unchanged both times. ✦ opened by Enter quotes Q, the total, the reorder point and the extra
// 200.00 without covering the cost table (PANEL-01); Esc returns focus to ✦. At 390 px, in English
// and in Chinese, case 8 with Qu 1 scrolls inside its tables only, nothing overflows and no number
// or header word is broken across lines (rule 28). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expect } from "vitest";
import { ma20Contrasts, ma20EconomicOrderQuantity } from "@erp/core/textbook";
import { economicOrderQuantityEn as en } from "../../../web/src/management/economic-order-quantity-labels-en.ts";
import { economicOrderQuantityZh as zh } from "../../../web/src/management/economic-order-quantity-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected, inputs } = ma20EconomicOrderQuantity;
const costs = (page: Page) => page.getByRole("table", { name: en["eoq.costs"], exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const explain = (page: Page) => button(page, en["eoq.explain"]);
const customHeader = (page: Page) =>
  costs(page).getByRole("columnheader", {
    name: en["eoq.column.custom"].replace("{q}", inputs.customQuantity ?? ""),
    exact: true,
  });

/** The cost table's total row: Q's total, then the custom size's when that column shows. */
async function expectTotals(page: Page, cells: string[]) {
  const row = costs(page)
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: en["eoq.row.total"], exact: true }) });
  const read = () => row.getByRole("cell").allTextContents();
  await expect.poll(read, { message: "MA-20: total", timeout: 10_000 }).toEqual(cells);
}

/** MA-20: 2,520.00 at Q beside 2,720.00 at Qu 400, and the reorder point 80. */
async function expectFigures(page: Page) {
  await expectTotals(page, [money(expected.total), money(expected.custom?.total ?? "")]);
  const reorder = page.getByRole("row").filter({
    has: page.getByRole("rowheader", { name: en["eoq.reorderPoint"], exact: true }),
  });
  await visible(reorder.getByRole("cell", { name: expected.reorderPoint, exact: true }));
}

/** Tab alone reaches every input and the button in page order; the ids reached are returned. */
async function tabOrder(page: Page) {
  const controls = page.locator(".eoq-inputs :is(input, button):not([disabled])");
  const reached: string[] = [];
  for (const control of await controls.all()) {
    await tabTo(page, control);
    reached.push(await control.evaluate((element) => element.id || element.textContent || ""));
  }
  return reached;
}

/** Tab to Qu and type over it (an empty `value` clears it), by keyboard only. */
async function typeCustom(page: Page, value: string) {
  const input = page.locator("#eoq-customQuantity");
  await tabTo(page, input);
  await page.keyboard.press("ControlOrMeta+A");
  if (value === "") await page.keyboard.press("Backspace");
  else await page.keyboard.type(value);
  assert.equal(await input.inputValue(), value, "MA-20: Qu typed");
}

/**
 * Rules 24 and 26 by keyboard: clearing Qu drops the custom column, refilling it brings the column
 * back; the Tab order and ✦ stay as in the default state each time.
 */
async function clearAndRefillCustom(page: Page, order: string[]) {
  const states = [
    ["cleared", "", () => customHeader(page).waitFor({ state: "detached" })],
    ["refilled", inputs.customQuantity ?? "", () => visible(customHeader(page))],
  ] as const;
  for (const [name, value, expectShown] of states) {
    await typeCustom(page, value);
    await expectShown();
    assert.deepEqual(await tabOrder(page), order, `MA-20 Qu ${name}: the Tab order is unchanged`);
    assert.ok(await explain(page).isEnabled(), `MA-20 Qu ${name}: ✦ usable`);
  }
  await expectFigures(page);
}

/** Case 8 with Qu 1 typed into the form (its longest numbers), for the narrow check. */
async function fillWidest(page: Page) {
  const widest = { ...ma20Contrasts.largest.inputs, customQuantity: "1" };
  for (const [field, value] of Object.entries(widest))
    await page.locator(`#eoq-${field}`).fill(value ?? "");
}

/** At 390 px in the page's current language with case 8: scroll inside, no break, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fillWidest(page);
    await expectTableContained(page, page.locator(".eoq-costs-table"), `MA-20 ${language}`);
    const layout = await brokenWords(page, ".eoq-table");
    assert.equal(layout.tables, 3, `MA-20 ${language}: quantity, costs and reorder point`);
    assert.deepEqual(layout.broken, [], `MA-20 ${language}: words kept on one line`);
    await expectNoOverflow(page, `MA-20 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["eoq.title"];
  await visible(page.getByRole("heading", { name: title, exact: true }));
}

/** With the panel open: the cost table's frame ends at the panel and no figure is under it. */
const keepsCostsClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: costs(page) });
  await expectFrameClear(frame, panel, { name: "MA-20 costs" });
  await expectNoOverflow(page, "MA-20");
};

/**
 * Opens MA-20 from the sample list at `list` by Tab and Enter, Tabs through every control, clears
 * and refills Qu, then ✦ by keyboard (Esc returns focus), then 390 px in en and zh.
 */
export async function walkMa20(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-20`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/economic-order-quantity"));
  await expectFigures(page);
  const order = await tabOrder(page);
  assert.equal(order.length, 8, "MA-20: 7 inputs and Load teaching sample MA-20");
  await clearAndRefillCustom(page, order);
  const quotes = [expected.quantity, expected.total, expected.reorderPoint, "200.00"];
  const clear = keepsCostsClear(page);
  await interpretStatements(page, writes, "MA-20", quotes, en["eoq.explain"], clear, "en");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}

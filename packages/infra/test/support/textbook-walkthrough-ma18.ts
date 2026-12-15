// FAMA-44 (D1130 AC6, AC7) MA-18, the joint product costing step of the management-accounting
// walk (en, green), by keyboard alone: "Open MA-18" in the companies list opens by Tab and Enter
// and fills the sample, Tab reaches every input and button, "Add joint product" adds J3 whose
// enabled Remove Tab reaches and Enter removes, restoring the sample; the comparison shows J1's three
// amounts 72,000.00 / 80,000.00 / 83,636.36 and the decision table its increment +18,000.00, and
// ✦ opened by Enter quotes them without covering the comparison (PANEL-01); Esc returns focus to
// ✦. At 390 px, in English and in Chinese, the page does not overflow and no amount or header word
// in either table is broken across lines (S59 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { ma18JointProducts } from "@erp/core/textbook";
import { jointProductsEn as en } from "../../../web/src/management/joint-products-labels-en.ts";
import { jointProductsZh as zh } from "../../../web/src/management/joint-products-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { physical, salesValue, netRealisable, decisions } = ma18JointProducts.expected;
const j1 = [physical[0], salesValue[0], netRealisable[0]].map((value) => value ?? "");
const j1Increment = decisions[0]?.increment ?? "";
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });

/** J1's first row in the comparison (amounts, before the unit costs) and its decision. */
async function expectFigures(page: Page) {
  const row = table(page, en["joint.results"]).getByRole("row", { name: /^J1 /u }).first();
  await visible(row);
  const cells = await row.getByRole("cell").allTextContents();
  assert.deepEqual(cells, j1.map(money), "MA-18 J1: physical, sales value, NRV");
  const decision = table(page, en["joint.decisions"]).getByRole("row", { name: /^J1 /u });
  const increment = await decision.getByRole("cell").nth(2).textContent();
  assert.equal(increment, `+${money(j1Increment)}`, "MA-18 J1: increment from processing");
}

/** At 390 px in the page's current language: both tables, no broken word, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const layout = await brokenWords(page, ".joint-table");
    assert.equal(layout.tables, 2, `MA-18 ${language}: the comparison and the decisions`);
    assert.deepEqual(layout.broken, [], `MA-18 ${language}: words kept on one line`);
    await expectNoOverflow(page, `MA-18 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["joint.title"];
  await visible(page.getByRole("heading", { name: title, exact: true }));
}

/**
 * Tab alone reaches every enabled control in the inputs card, in page order: the joint cost, each
 * product's name, quantity, price, further cost and final price, and the enabled buttons. With
 * MA-18's two products that is 11 inputs, "Add joint product" and "Load teaching sample MA-18"
 * (removing is disabled at two); with a third product, 16 inputs, three Removes and
 * "Load teaching sample MA-18" (adding is disabled at three).
 */
async function tabThroughInputs(page: Page, expected: { inputs: number; buttons: number }) {
  const controls = page.locator(".joint-inputs :is(input, button):not([disabled])");
  const reached = { inputs: 0, buttons: 0 };
  for (const control of await controls.all()) {
    await tabTo(page, control);
    const tag = await control.evaluate((element) => element.tagName);
    reached[tag === "INPUT" ? "inputs" : "buttons"]++;
  }
  assert.deepEqual(reached, expected, "MA-18: Tab reaches every control");
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/**
 * By keyboard: "Add joint product" adds J3 and enables every Remove; Tab reaches them all; Enter
 * on "Remove J3" brings back MA-18's two products, its figures and its controls.
 */
async function addAndRemoveJ3(page: Page) {
  await activate(page, button(page, en["joint.add"]));
  const removeJ3 = button(page, en["joint.remove"].replace("{code}", "J3"));
  await visible(removeJ3);
  await tabThroughInputs(page, { inputs: 16, buttons: 4 });
  await activate(page, removeJ3);
  await removeJ3.waitFor({ state: "detached" });
  await expectFigures(page);
  await tabThroughInputs(page, { inputs: 11, buttons: 2 });
}

/** With the panel open: it covers no part of the comparison and nothing overflows. */
const keepsComparisonClear = (page: Page) => async (panel: Locator) => {
  await expectClear(table(page, en["joint.results"]), panel, "MA-18 comparison");
  await expectNoOverflow(page, "MA-18");
};

/**
 * Opens MA-18 from the sample list at `list` by Tab and Enter, Tabs through every control, adds
 * and removes J3, checks J1, then ✦ by keyboard (Esc returns focus), then 390 px in en and zh.
 */
export async function walkMa18(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-18`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/joint-products"));
  await expectFigures(page);
  await tabThroughInputs(page, { inputs: 11, buttons: 2 });
  await addAndRemoveJ3(page);
  const quotes = [...j1, j1Increment];
  const clear = keepsComparisonClear(page);
  await interpretStatements(page, writes, "MA-18", quotes, en["joint.explain"], clear, "en");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}

// FAMA-42 (D1120 AC6, AC7) MA-17, the support department cost allocation step of the
// management-accounting walk (en, green), by keyboard alone: "Open MA-17" in the companies list
// opens by Tab and Enter and fills the sample, Tab reaches every input and move-up, the comparison
// shows P1's three amounts 55,277.78 / 53,111.11 / 53,877.55, and ✦ opened by Enter quotes them
// without covering the comparison (PANEL-01); Esc returns focus to ✦. At 390 px, in English and
// in Chinese, the page does not overflow and no amount or header word is broken across lines
// (S58 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { ma17SupportAllocation } from "@erp/core/textbook";
import { supportAllocationEn as en } from "../../../web/src/management/support-allocation-labels-en.ts";
import { supportAllocationZh as zh } from "../../../web/src/management/support-allocation-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { direct, stepDown, reciprocal } = ma17SupportAllocation.expected;
const p1 = [direct[0], stepDown.totals[0], reciprocal.totals[0]].map((value) => value ?? "");
const comparison = (page: Page, t: typeof en | typeof zh) =>
  page.getByRole("table", { name: t["support.results"], exact: true });

/** P1's row in the comparison: one amount per method, in column order. */
async function expectFigures(page: Page) {
  const row = comparison(page, en).getByRole("row", { name: /^P1 /u });
  await visible(row);
  const cells = await row.getByRole("cell").allTextContents();
  assert.deepEqual(cells, p1.map(money), "MA-17 P1: direct, step-down, reciprocal");
}

/** At 390 px in the page's current language: one comparison, no broken word, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const layout = await brokenWords(page, ".support-table");
    assert.equal(layout.tables, 1, `MA-17 ${language}: the three methods in one comparison`);
    assert.deepEqual(layout.broken, [], `MA-17 ${language}: words kept on one line`);
    await expectNoOverflow(page, `MA-17 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["support.title"];
  await visible(page.getByRole("heading", { name: title, exact: true }));
}

/**
 * Tab alone reaches every enabled control in the inputs card, in page order: MA-17's twelve
 * inputs (two support rows of name, cost and three shares; two production names) and its one
 * move-up among them.
 */
async function tabThroughInputs(page: Page) {
  const controls = page.locator(".support-inputs :is(input, button):not([disabled])");
  const moveUp = en["support.moveUpLabel"].replace("{code}", "");
  const reached = { inputs: 0, moves: 0 };
  for (const control of await controls.all()) {
    await tabTo(page, control);
    if ((await control.evaluate((element) => element.tagName)) === "INPUT") reached.inputs++;
    if ((await control.getAttribute("aria-label"))?.startsWith(moveUp)) reached.moves++;
  }
  assert.deepEqual(reached, { inputs: 12, moves: 1 }, "MA-17: Tab reaches every input and move-up");
}

/** With the panel open: it covers no part of the comparison and nothing overflows. */
const keepsComparisonClear = (page: Page) => async (panel: Locator) => {
  await expectClear(comparison(page, en), panel, "MA-17 comparison");
  await expectNoOverflow(page, "MA-17");
};

/**
 * Opens MA-17 from the sample list at `list` by Tab and Enter, Tabs through every input and
 * move-up, checks P1, then ✦ by keyboard (Esc returns focus), then 390 px in en and zh.
 */
export async function walkMa17(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-17`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/support-allocation"));
  await expectFigures(page);
  await tabThroughInputs(page);
  const clear = keepsComparisonClear(page);
  await interpretStatements(page, writes, "MA-17", p1, en["support.explain"], clear, "en");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}

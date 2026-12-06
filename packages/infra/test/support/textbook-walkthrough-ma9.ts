// FAMA-19 (D945, D946) MA-9, the special order step of the management-accounting walk (en, green,
// mouse): "Open MA-9" in the companies list fills the sample, the page shows the incremental profit
// −3,000.00 and "Reject", the minimum price 221.43 and both profits, and ✦ quotes the opportunity
// cost 72000.00 without covering either table's numbers (PANEL-01). At 390 px the page does not
// overflow and the profit comparison scrolls inside its own frame with the item column held in
// view. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { ma9SpecialOrder } from "@erp/core/textbook";
import { specialOrderEn as en } from "../../../web/src/management/special-order-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import {
  interpretByMouse,
  interpretPanel,
  money,
  type WriteGuard,
} from "./textbook-walkthrough.ts";

const { incremental, minimumPrice, profit } = ma9SpecialOrder.expected;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

/** The incremental profit and the decision in words, the minimum price and both profits. */
async function expectFigures(page: Page) {
  const shown = table(page, en["specialOrder.incrementalTable"]);
  await visible(shown.getByRole("cell", { name: money(incremental.profit), exact: true }));
  const decision = page.getByRole("status").filter({ hasText: en["specialOrder.decision.reject"] });
  await visible(decision.getByText(money(minimumPrice), { exact: false }));
  const compared = table(page, en["specialOrder.profitTable"]);
  for (const value of [profit.withoutOrder, profit.withOrder])
    await visible(compared.getByRole("cell", { name: money(value), exact: true }));
}

/**
 * The profit comparison scrolls in its frame: it can scroll, scrolling to the far right moves it,
 * and the first row's item cell is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyItem(page: Page) {
  const frame = page.locator(".special-order-frame");
  const widths = await frame.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
  }));
  assert.ok(widths.scroll > widths.client, `the table scrolls sideways: ${JSON.stringify(widths)}`);
  const moved = await frame.evaluate((element) => {
    const before = element.scrollLeft;
    element.scrollLeft = element.scrollWidth;
    return { before, after: element.scrollLeft };
  });
  assert.ok(moved.after > moved.before, `scrolled to the far right: ${JSON.stringify(moved)}`);
  const item = await box(frame.getByRole("rowheader").first());
  const held = await box(frame);
  assert.ok(item.x >= held.x && item.x + item.width <= held.x + held.width, "item cell in view");
}

/** At 390 px: no page overflow, then the three-step scroll check. */
async function expectNarrow(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
    await expectStickyItem(page);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Opens MA-9 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa9(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-9`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/special-order"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrow(page);
  const quotes = [incremental.opportunityCost];
  const opener = button(page, `✦ ${en["specialOrder.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  // PANEL-01 acceptance 1: with ✦ open the numbers of both tables end left of the panel.
  const panel = interpretPanel(page, "en");
  for (const name of [en["specialOrder.incrementalTable"], en["specialOrder.profitTable"]])
    await expectClear(table(page, name), panel, `MA-9 ${name}`);
  await expectNoOverflow(page, "MA-9");
}

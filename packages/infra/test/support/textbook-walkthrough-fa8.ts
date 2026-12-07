// FAMA-20 (D957, D958) FA-8, the inventory costing step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-8" in the companies list fills the sample, the comparison table shows
// first in first out's cost of goods sold 39,350.00 and the weighted average's 39,795.92, and ✦
// quotes the moving average's 39500.69 without covering the table's numbers (PANEL-01). At 390 px
// the page does not overflow and the comparison table scrolls inside its own frame with the
// method column held in view. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { fa8InventoryCosting as fa8 } from "@erp/core/textbook";
import { inventoryCostingZh as zh } from "../../../web/src/inventory/inventory-costing-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

const comparison = (page: Page) =>
  page.getByRole("table", { name: zh["costing.comparison"], exact: true });

/** The comparison table's cost of goods sold under first in first out and the weighted average. */
async function expectFigures(page: Page) {
  const table = comparison(page);
  for (const method of ["fifo", "weightedAverage"] as const)
    await visible(table.getByText(money(fa8.expected[method].costOfGoodsSold)));
}

/**
 * The comparison table scrolls in its frame: it can scroll, scrolling to the far right moves it,
 * and the first row's method name is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyMethod(page: Page) {
  const frame = page.locator(".inventory-costing-comparison");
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
  const method = await box(frame.getByRole("rowheader").first());
  const held = await box(frame);
  assert.ok(
    method.x >= held.x && method.x + method.width <= held.x + held.width,
    "method name in view",
  );
}

/** At 390 px: no page overflow, then the three-step scroll check. */
async function expectNarrow(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 1100 });
  try {
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
    await expectStickyMethod(page);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** FA-8 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa8(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-8", `#/inventory-costing?company=${host}`);
  await expectFigures(page);
  const quotes = [fa8.expected.movingAverage.costOfGoodsSold];
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the comparison's numbers end left of the panel.
  await interpretStatements(
    page,
    guard,
    "FA-8",
    quotes,
    `✦ ${zh["costing.explain"]}`,
    async (panel) => {
      await expectClear(comparison(page), panel, "FA-8 comparison table");
      await expectNoOverflow(page, "FA-8");
    },
  );
  await expectNarrow(page);
}

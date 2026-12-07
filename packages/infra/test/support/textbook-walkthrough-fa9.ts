// FAMA-22 (D979) FA-9, the inventory write-down step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-9" in the companies list fills the sample, the item table shows the
// required allowance 7,836.45 and the totals' "计提 2,836.45", and ✦ quotes 7836.45 without
// covering the item table's numbers (PANEL-01). At 390 px the page does not overflow and the item
// table scrolls inside its own frame with the item column held in view. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { fa9InventoryWriteDown as fa9 } from "@erp/core/textbook";
import { inventoryWriteDownZh as zh } from "../../../web/src/inventory/inventory-write-down-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

const itemTable = (page: Page) =>
  page.getByRole("table", { name: zh["writeDown.itemTable"], exact: true });

/** The calendars' required allowance in the item table and the net provision in the totals. */
async function expectFigures(page: Page) {
  const { totals } = fa9.expected;
  await visible(itemTable(page).getByText(money(totals.requiredAllowance), { exact: true }));
  const provision = `${zh["writeDown.provision"]} ${money(totals.adjustment.amount)}`;
  await visible(page.getByRole("status").filter({ hasText: provision }));
}

/**
 * The item table scrolls in its frame: it can scroll, scrolling to the far right moves it, and
 * the first row's item name is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyItem(page: Page) {
  const frame = page.locator(".inventory-write-down-items");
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
  assert.ok(item.x >= held.x && item.x + item.width <= held.x + held.width, "item name in view");
}

/** At 390 px: no page overflow, then the three-step scroll check. */
async function expectNarrow(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 1100 });
  try {
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
    await expectStickyItem(page);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** FA-9 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa9(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-9", `#/inventory-write-down?company=${host}`);
  await expectFigures(page);
  const quotes = [fa9.expected.totals.requiredAllowance];
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the item table's numbers end left of the panel.
  await interpretStatements(
    page,
    guard,
    "FA-9",
    quotes,
    `✦ ${zh["writeDown.explain"]}`,
    async (panel) => {
      await expectClear(itemTable(page), panel, "FA-9 item table");
      await expectNoOverflow(page, "FA-9");
    },
  );
  await expectNarrow(page);
}

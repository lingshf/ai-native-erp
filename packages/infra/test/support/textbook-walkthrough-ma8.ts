// FAMA-17 (D937, D940) MA-8, the process costing step of the management-accounting walk (en,
// green, mouse): "Open MA-8" in the companies list fills the sample, the table shows both costs
// per unit completed — 49.00 and 48.53 — and ✦ quotes 48.53. At 390 px the page does not overflow
// and the comparison scrolls inside its own frame with the item column held in view. Nothing is
// written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { ma8ProcessCosting } from "@erp/core/textbook";
import { processCostingEn as en } from "../../../web/src/management/process-costing-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { interpretByMouse, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { weightedAverage, fifo } = ma8ProcessCosting.expected;
const shown = (cost: typeof weightedAverage.completed.averageUnitCost) =>
  cost.status === "value" ? cost.value : "";
const table = (page: Page) =>
  page.getByRole("table", { name: en["processCosting.results"], exact: true });
const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

/** The cost per unit completed of both methods, on its own row (D940 ①). */
async function expectAverages(page: Page) {
  const row = table(page).getByRole("row", {
    name: new RegExp(`^${en["processCosting.row.averageUnitCost"]}`, "u"),
  });
  await visible(
    row.getByRole("cell", {
      name: money(shown(weightedAverage.completed.averageUnitCost)),
      exact: true,
    }),
  );
  await visible(
    row.getByRole("cell", { name: money(shown(fifo.completed.averageUnitCost)), exact: true }),
  );
}

/**
 * The comparison scrolls in its frame: it can scroll, scrolling to the far right moves it, and the
 * first row's item cell is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyItem(page: Page) {
  const frame = page.locator(".process-costing-frame");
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

/** Opens MA-8 from the sample list at `list`, checks the table and 390 px, then the ✦ answer. */
export async function walkMa8(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-8`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/process-costing"));
  await expectAverages(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrow(page);
  const quotes = [money(shown(fifo.completed.averageUnitCost))];
  const opener = button(page, `✦ ${en["processCosting.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

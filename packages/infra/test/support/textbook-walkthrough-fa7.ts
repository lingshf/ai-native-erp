// FAMA-18 (D944, D946) FA-7, the bad debt allowance step of the financial-accounting walk (zh,
// red, keyboard only): "打开 FA-7" in the companies list fills the sample, the page shows the
// required allowance 10,205.78 and this period's provision 3,405.78, and ✦ quotes 3405.78 without covering the loss table's numbers (PANEL-01). At
// 390 px the page does not overflow and the bucket table scrolls inside its own frame with the
// bucket-name column held in view. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { fa7BadDebtAllowance as fa7 } from "@erp/core/textbook";
import { badDebtAllowanceZh as zh } from "../../../web/src/receivables/bad-debt-allowance-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

const lossTable = (page: Page) =>
  page.getByRole("table", { name: zh["badDebt.lossTable"], exact: true });

/** The required allowance in the loss table's total row and the provision in the status card. */
async function expectFigures(page: Page) {
  const losses = lossTable(page);
  await visible(losses.getByText(money(fa7.expected.requiredAllowance), { exact: true }));
  await visible(
    page.getByRole("status").filter({ hasText: money(fa7.expected.adjustment.amount) }),
  );
}

/**
 * The bucket table scrolls in its frame: it can scroll, scrolling to the far right moves it, and
 * the first row's bucket-name cell is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyName(page: Page) {
  const frame = page.locator(".bad-debt-buckets .grid-wrap");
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
  const name = await box(frame.getByRole("cell").first());
  const held = await box(frame);
  assert.ok(name.x >= held.x && name.x + name.width <= held.x + held.width, "name cell in view");
}

/** At 390 px: no page overflow, then the three-step scroll check. */
async function expectNarrow(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 1100 });
  try {
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
    await expectStickyName(page);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** FA-7 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa7(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-7", `#/bad-debt-allowance?company=${host}`);
  await expectFigures(page);
  const quotes = [fa7.expected.adjustment.amount];
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the loss table's numbers end left of the panel.
  await interpretStatements(
    page,
    guard,
    "FA-7",
    quotes,
    `✦ ${zh["badDebt.explain"]}`,
    async (panel) => {
      await expectClear(lossTable(page), panel, "FA-7 loss table");
      await expectNoOverflow(page, "FA-7");
    },
  );
  await expectNarrow(page);
}

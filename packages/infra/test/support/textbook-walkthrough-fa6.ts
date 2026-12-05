// FAMA-16 (D935, D936) FA-6, the bank reconciliation of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-6" in the companies list fills the sample, the statement balances at
// 62,000.00, ✦ quotes 62000.00, and at 390 px the two sides stack while the item tables scroll
// inside their own frame with the memo column held in view.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { fa6BankReconciliation as fa6 } from "@erp/core/textbook";
import { bankReconciliationZh as zh } from "../../../web/src/bank/bank-reconciliation-labels.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const side = (page: Page, key: "bookSide" | "bankSide") =>
  page.getByRole("table", { name: zh[`bankReconciliation.${key}`], exact: true });
const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

/** Both sides end on the textbook's adjusted balance and the verdict is said in words. */
async function expectBalanced(page: Page) {
  const adjusted = zh["bankReconciliation.row.adjusted"];
  for (const [key, figures] of [
    ["bookSide", fa6.expected.book],
    ["bankSide", fa6.expected.bank],
  ] as const) {
    const row = side(page, key).getByRole("row", { name: new RegExp(`^${adjusted}`, "u") });
    assert.equal(await row.textContent(), `${adjusted}${money(figures.adjusted)}`);
  }
  await visible(
    page.getByRole("status").filter({ hasText: zh["bankReconciliation.verdict.balanced"] }),
  );
}

/**
 * The item table scrolls in its frame: it can scroll, scrolling to the far right moves it, and the
 * memo cell of the first row is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyMemo(page: Page) {
  const frame = page.locator(".bank-reconciliation-items .grid-wrap").first();
  const widths = await frame.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
  }));
  assert.ok(
    widths.scroll > widths.client,
    `the item table scrolls sideways: ${JSON.stringify(widths)}`,
  );
  const moved = await frame.evaluate((element) => {
    const before = element.scrollLeft;
    element.scrollLeft = element.scrollWidth;
    return { before, after: element.scrollLeft };
  });
  assert.ok(moved.after > moved.before, `scrolled to the far right: ${JSON.stringify(moved)}`);
  const memo = await box(frame.getByRole("cell").first());
  const shown = await box(frame);
  assert.ok(memo.x >= shown.x && memo.x + memo.width <= shown.x + shown.width, "memo cell in view");
}

/** At 390 px: no page overflow, the bank side below the book side, the memo column held. */
async function expectNarrow(page: Page) {
  await page.setViewportSize({ width: 390, height: 1100 });
  try {
    await expect390(page);
  } finally {
    await page.setViewportSize({ width: 1440, height: 1100 });
  }
}

async function expect390(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(width <= 390, `the page fits 390 px: ${width}`);
  const book = await box(side(page, "bookSide"));
  const bank = await box(side(page, "bankSide"));
  assert.ok(bank.y >= book.y + book.height, "the bank side stacks below the book side");
  await expectStickyMemo(page);
}

/** FA-6 from the list of `host`, the company the student has open: the statement, ✦, 390 px. */
export async function walkFa6(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-6", `#/bank-reconciliation?company=${host}`);
  await expectBalanced(page);
  const quotes = [fa6.expected.book.adjusted, zh["bankReconciliation.verdict.balanced"]];
  const opener = `✦ ${zh["bankReconciliation.explain"]}`;
  await interpretStatements(page, guard, "FA-6", quotes, opener);
  await expectNarrow(page);
}

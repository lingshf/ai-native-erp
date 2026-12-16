// FAMA-65 (D1258) MA-27 at 390 px, D1253 ① (FAMA-68's MA-28 shares it by table selector): the item column at least 8rem with no word broken
// inside it, the widest figure on one line inside its cell, and each result table inside itself.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { expectTableContained } from "./ai-interpret-layout.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";

/** The item column's least width in rem (D1253 ①), measured against the page's root font size. */
const ITEM_COLUMN_REM = 8;

/**
 * D1253 ①: the item column's narrowest cell, its `overflow-wrap`, the non-Han words in it drawn
 * on more than one rect, and the widest figure cell's rects and whether it fits its box.
 */
const itemColumn = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) => {
    const items = all.flatMap((table) => [...table.querySelectorAll("tbody th")]);
    const broken: string[] = [];
    for (const item of items) {
      const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(/[^\s\p{Script=Han}]+/gu)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          if (range.getClientRects().length !== 1) broken.push(word[0]);
        }
      }
    }
    const figures = all.flatMap((table) => [...table.querySelectorAll<HTMLElement>("td.num")]);
    const widest = figures.reduce((a, b) =>
      (b.textContent ?? "").length > (a.textContent ?? "").length ? b : a,
    );
    const range = document.createRange();
    range.selectNodeContents(widest);
    return {
      narrowest: Math.min(...items.map((item) => item.getBoundingClientRect().width)),
      rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
      wraps: [...new Set(items.map((item) => getComputedStyle(item).overflowWrap))],
      broken,
      widest: {
        text: widest.textContent,
        rects: range.getClientRects().length,
        fits: widest.scrollWidth <= widest.clientWidth,
      },
    };
  });

/**
 * The figures whole on one line, the item column wide and unbroken, and each of the `count`
 * result tables `selector` finds inside itself.
 */
export async function expectItemLayout(page: Page, selector: string, count: number, at: string) {
  const column = await itemColumn(page, selector);
  const least = ITEM_COLUMN_REM * column.rem;
  assert.ok(column.narrowest >= least, `${at}: item column ${column.narrowest} < ${least} px`);
  assert.deepEqual(column.wraps, ["normal"], `${at}: item column overflow-wrap`);
  assert.deepEqual(column.broken, [], `${at}: no word broken in the item column`);
  assert.equal(column.widest.rects, 1, `${at}: ${column.widest.text} on one line`);
  assert.ok(column.widest.fits, `${at}: ${column.widest.text} fits its cell`);
  const layout = await brokenWords(page, selector);
  assert.equal(layout.tables, count, `${at}: the ${count} result tables`);
  assert.deepEqual(layout.broken, [], `${at}: numbers and headers kept on one line`);
  for (const table of await page.locator(selector).all())
    await expectTableContained(page, table, at);
}

/** MA-27's three result tables. */
export const expectLayout = (page: Page, at: string) => expectItemLayout(page, ".flv-table", 3, at);

// FAMA-42: the "no word broken across lines" probe (S56/S58 rule 3) as one helper, so a new walk
// step does not copy it again. FA-20, FA-21 and MA-16 still hold their own copies of the same code.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

/**
 * In the tables matched by `selector`, the amount cells and header words whose boxes span more
 * than one line: a Range over each run of non-Han characters, its client rects' tops compared.
 * Each kind of cell names its own words: a header may break after a hyphen ("Straight-" /
 * "bond value", S82 ④), so its words end at hyphens too; an amount is one word up to a space.
 */
export const brokenWords = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((tables) => {
    const wordsByCell = [
      { cells: "thead th", words: /[^\s\p{Script=Han}-]+/gu },
      { cells: "td.num", words: /[^\s\p{Script=Han}]+/gu },
    ];
    /** The `words` of `cell` drawn on more than one line. */
    const brokenIn = (cell: Element, words: RegExp) => {
      const found: string[] = [];
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(words)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
          if (tops.size > 1) found.push(word[0]);
        }
      }
      return found;
    };
    const broken = wordsByCell.flatMap(({ cells, words }) =>
      tables
        .flatMap((table) => [...table.querySelectorAll(cells)])
        .flatMap((cell) => brokenIn(cell, words)),
    );
    return { tables: tables.length, broken };
  });

/** S82 ④: `table` shown whole in its `.grid-wrap`, with nothing to scroll sideways. */
export async function expectTableFits(table: Locator, at: string) {
  const fit = await table.evaluate((element) => {
    const wrap = element.closest(".grid-wrap") as HTMLElement;
    return { scroll: wrap.scrollWidth, client: wrap.clientWidth };
  });
  assert.ok(fit.scroll <= fit.client, `${at}: ${JSON.stringify(fit)}: the table scrolls sideways`);
}

/**
 * The elements `selector` matches (field labels, claims, footnotes): none cut off, and no English
 * word in them drawn on more than one rect.
 */
export async function expectTextWhole(page: Page, selector: string, at: string) {
  const texts = await page.locator(selector).evaluateAll((all) =>
    all.map((element) => {
      const broken: string[] = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(/[A-Za-z()%]+/g)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          if (range.getClientRects().length !== 1) broken.push(word[0]);
        }
      }
      const clipped = element.scrollWidth > element.clientWidth + 1;
      return { text: element.textContent ?? "", broken, clipped };
    }),
  );
  const cut = texts.filter(({ clipped, broken }) => clipped || broken.length);
  assert.deepEqual(cut, [], `${at}: labels, claims and footnote whole`);
}

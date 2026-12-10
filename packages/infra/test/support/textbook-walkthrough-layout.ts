// FAMA-42: the "no word broken across lines" probe (S56/S58 rule 3) as one helper, so a new walk
// step does not copy it again. FA-20, FA-21 and MA-16 still hold their own copies of the same code.
import type { Page } from "playwright";

/**
 * In the tables matched by `selector`, the amount cells and header words whose boxes span more
 * than one line: a Range over each run of non-Han characters, its client rects' tops compared.
 */
export const brokenWords = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((tables) => {
    const broken: string[] = [];
    for (const cell of tables.flatMap((t) => [...t.querySelectorAll("thead th, td.num")])) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(/[^\s\p{Script=Han}]+/gu)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
          if (tops.size > 1) broken.push(word[0]);
        }
      }
    }
    return { tables: tables.length, broken };
  });

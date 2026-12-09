// GL-COST-04 (D1083): the general ledger check stays readable at 390 px in real Chrome — no word
// of its headings, row names or amounts is split across lines (Han text may wrap between
// characters), and the check fits without scrolling sideways.
import assert from "node:assert/strict";
import type { Page } from "playwright";

/** Words in the check's cells whose boxes span more than one line, and checks wider than their box. */
const layout = (page: Page) =>
  page.locator(".costing-gl-check").evaluateAll((checks) => {
    const broken: string[] = [];
    for (const cell of checks.flatMap((check) => [...check.querySelectorAll("th, td")])) {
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
    const scrolling = checks
      .flatMap((check) => [...check.querySelectorAll(".grid-wrap")])
      .filter((wrap) => wrap.scrollWidth > wrap.clientWidth + 1)
      .map((wrap) => ({ content: wrap.scrollWidth, box: wrap.clientWidth }));
    return { checks: checks.length, broken, scrolling };
  });

/** At 390 px: at least one check, no word split across lines, no sideways scroll in the check. */
export async function expectGlCheckReadable(page: Page, name: string) {
  const size = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const { checks, broken, scrolling } = await layout(page);
    assert.ok(checks > 0, `${name}: the general ledger check is shown`);
    assert.deepEqual(broken, [], `${name}: words split across lines at 390 px`);
    assert.deepEqual(scrolling, [], `${name}: the check scrolls sideways at 390 px`);
  } finally {
    if (size) await page.setViewportSize(size);
  }
}

import { REVEAL_MARGIN, bottomRevealMargin, placementProblem, tableRevealPlan } from "../screen.mjs";

// Placement checks, kept free of config.mjs (which needs a browser and CLI arguments) so screen.selftest.mjs can drive them.

export function must(condition, message) {
  if (!condition) throw new Error(`assertion failed: ${message}`);
}

/** The fixed top bar's height, which the page also sets as its scroll-padding-top. */
const topBarHeight = (page) => page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);

/** Probe for mustBeOnScreen; the fake browser recognises it by the marker comment. */
export const isTable = (element /* table-probe */) => element.tagName === "TABLE";

/**
 * Fails unless the first match is visible, fully inside the viewport (and inside `within`, a scroll container, when given) and
 * not covered: the element at its centre point must be the element itself or one of its descendants.
 */
export async function mustBeOnScreen(page, locator, what, within) {
  const target = locator.first();
  await target.waitFor({ state: "visible" });
  let box = await target.boundingBox();
  let plan = within ? null : tableRevealPlan(box, page.viewportSize(), await topBarHeight(page));
  if (plan) {
    await revealTop(page, target, plan.margin);
    if (plan.kind === "tall") {
      // A table has its header row; any other block (v0.51.0 run 3: the FA-38 and MA-33 result blocks, 1082 and 908 px) has its first child, the title.
      const head = (await target.evaluate(isTable)) ? target.locator("tr").first() : target.locator(":scope > *").first();
      await mustBeOnScreen(page, head, `${what} ${(await target.evaluate(isTable)) ? "header row" : "title"}`);
      // A calculator table opens with a one-cell note row ("负数带负号。"); the first data row is the first one with a second cell.
      const data = target.locator("tbody tr:has(td:nth-child(2))");
      if ((await data.count()) > 0) await mustBeOnScreen(page, data.first(), `${what} first data row`);
      return;
    }
    box = await target.boundingBox();
  }
  const problem = placementProblem(what, box, page.viewportSize(), within ? await within.boundingBox() : undefined);
  must(problem === null, problem);
  // Every element outside a scroll container is also probed 2 px below its top edge: the fixed top bar must not sit over the heading end of it.
  const uncovered = await target.evaluate(
    (element, topEdge) => {
      const rect = element.getBoundingClientRect();
      const points = [[rect.x + rect.width / 2, rect.y + rect.height / 2]];
      if (topEdge) points.push([rect.x + rect.width / 2, rect.y + 2]);
      for (const [x, y] of points) {
        const top = document.elementFromPoint(x, y);
        if (top === null || !element.contains(top))
          return top === null ? "nothing" : `${top.tagName.toLowerCase()} "${(top.textContent ?? "").slice(0, 30)}"`;
      }
      return "";
    },
    !within,
  );
  must(uncovered === "", `${what} is covered by another element (${uncovered})`);
}
/**
 * Scrolls the element's top edge to `topMargin` px below the viewport top, so the heading above it shows with it (the opened sample
 * lands scrolled past it). Without `topMargin`, an element that fits the viewport gets min(REVEAL_MARGIN, viewport - height), so it also
 * ends inside the viewport. mustBeOnScreen still decides.
 */
export async function revealTop(page, locator, topMargin) {
  const target = locator.first();
  await target.waitFor({ state: "visible" });
  const viewport = page.viewportSize();
  const bar = await topBarHeight(page);
  const box = await target.boundingBox();
  // An element that cannot fit below the top bar (the page's scroll-padding-top) is not settled to a top under it.
  const fits = box !== null && box.height <= viewport.height - bar;
  const margin = topMargin ?? (fits ? Math.max(bar, Math.min(REVEAL_MARGIN, viewport.height - box.height)) : REVEAL_MARGIN);
  await target.evaluate((element, offset) => {
    element.style.scrollMarginTop = `${offset}px`;
    element.scrollIntoView({ block: "start", behavior: "instant" });
    element.style.scrollMarginTop = "";
  }, margin);
  await page.waitForTimeout(200);
  if (fits) await settleTop(page, target, margin);
}

/**
 * Scrolls the page (and every scroll container around the element) so the element's bottom edge sits above the viewport bottom: the heading and figures above it
 * come into view with it. The gap is REVEAL_MARGIN, less when the element would otherwise end up under the top bar (bottomRevealMargin; the bar height is the page's
 * scroll-padding-top). The ✦ panel is position: fixed, so it stays on screen. The scenes assert the result with mustBeOnScreen; nothing here loosens that check.
 */
export async function revealBottom(page, locator) {
  const target = locator.last();
  await target.waitFor({ state: "visible" });
  const box = await target.boundingBox();
  const bar = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
  const margin = box === null ? REVEAL_MARGIN : bottomRevealMargin(box.height, page.viewportSize().height, bar);
  await target.evaluate((element, offset) => {
    element.style.scrollMarginBottom = `${offset}px`;
    element.scrollIntoView({ block: "end", behavior: "instant" });
    element.style.scrollMarginBottom = "";
  }, margin);
  await page.waitForTimeout(200);
}

/** The page keeps its own offset above a revealed element (v0.51.0 run 2: scroll-margin 120 landed MA-33 at y 168, 48 px lower); this moves the element to `top` so an element that fits is not cut below. It never loosens the check: an element the page cannot scroll that far still fails. */
async function settleTop(page, locator, top) {
  const box = await locator.boundingBox();
  if (box === null || Math.abs(box.y - top) <= 1) return;
  await page.evaluate((delta) => window.scrollBy(0, delta), box.y - top);
  await page.waitForTimeout(200);
}

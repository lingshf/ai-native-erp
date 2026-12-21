import { REVEAL_MARGIN, placementProblem, tableRevealPlan } from "../screen.mjs";

// Placement checks, kept free of config.mjs (which needs a browser and CLI arguments) so screen.selftest.mjs can drive them.

export function must(condition, message) {
  if (!condition) throw new Error(`assertion failed: ${message}`);
}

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
  const plan = within || !(await target.evaluate(isTable)) ? null : tableRevealPlan(box, page.viewportSize());
  if (plan) {
    await revealTop(page, target, plan.margin);
    if (plan.kind === "tall") {
      await mustBeOnScreen(page, target.locator("tr").first(), `${what} header row`);
      // A calculator table opens with a one-cell note row ("负数带负号。"); the first data row is the first one with a second cell.
      const data = target.locator("tbody tr:has(td:nth-child(2))");
      if ((await data.count()) > 0) await mustBeOnScreen(page, data.first(), `${what} first data row`);
      return;
    }
    box = await target.boundingBox();
  }
  const problem = placementProblem(what, box, page.viewportSize(), within ? await within.boundingBox() : undefined);
  must(problem === null, problem);
  const uncovered = await target.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    if (top !== null && element.contains(top)) return "";
    return top === null ? "nothing" : `${top.tagName.toLowerCase()} "${(top.textContent ?? "").slice(0, 30)}"`;
  });
  must(uncovered === "", `${what} is covered by another element (${uncovered})`);
}

/** Scrolls the element's top edge to `topMargin` (default REVEAL_MARGIN) px below the viewport top, so the heading above it shows with it (the opened sample lands scrolled past it). mustBeOnScreen still decides. */
export async function revealTop(page, locator, topMargin = REVEAL_MARGIN) {
  await locator.first().waitFor({ state: "visible" });
  await locator.first().evaluate((element, margin) => {
    element.style.scrollMarginTop = `${margin}px`;
    element.scrollIntoView({ block: "start", behavior: "instant" });
    element.style.scrollMarginTop = "";
  }, topMargin);
  await page.waitForTimeout(200);
}

// FAMA-21 (D959): the 390 px check shared by the calculator walks (MA-9, MA-10): the page does not
// overflow, and the frame named by `selector` scrolls sideways with its item column held in view.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

const box = async (target: Locator) => {
  const found = await target.boundingBox();
  assert.ok(found, `${target} is laid out`);
  return found;
};

/**
 * The table scrolls in its frame: it can scroll, scrolling to the far right moves it, and the first
 * row's item cell is still inside the frame afterwards (D940 ⑤, in this order).
 */
async function expectStickyItem(page: Page, selector: string) {
  const frame = page.locator(selector);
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

/** At 390 px: no page overflow, then the three-step scroll check of the frame at `selector`. */
export async function expectNarrowSticky(page: Page, selector: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
    await expectStickyItem(page, selector);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** The frame is wider inside than out, and scrolling it to the far right moves it. */
async function expectScrolls(frame: Locator, name: string) {
  const moved = await frame.evaluate((element) => {
    const before = element.scrollLeft;
    element.scrollLeft = element.scrollWidth;
    const after = element.scrollLeft;
    element.scrollLeft = before;
    return { scroll: element.scrollWidth, client: element.clientWidth, before, after };
  });
  assert.ok(
    moved.scroll > moved.client,
    `the ${name} has room to scroll: ${JSON.stringify(moved)}`,
  );
  assert.ok(moved.after > moved.before, `the ${name} scrolls sideways: ${JSON.stringify(moved)}`);
}

/**
 * At 390 px the frame at `selector` scrolls sideways itself instead of widening the page; with
 * `scrolls`, it must also actually overflow its frame and move when scrolled (FAMA-33 AC7).
 */
export async function expectNarrowFramed(
  page: Page,
  selector: string,
  name: string,
  { scrolls = false }: { scrolls?: boolean } = {},
) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const frame = page.locator(selector);
    const overflow = await frame.evaluate((element) => getComputedStyle(element).overflowX);
    assert.ok(
      ["auto", "scroll"].includes(overflow),
      `the ${name} scrolls in its frame: ${overflow}`,
    );
    if (scrolls) await expectScrolls(frame, name);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

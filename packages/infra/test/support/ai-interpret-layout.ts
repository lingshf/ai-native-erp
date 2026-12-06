// PANEL-01 (D947): geometry checks for ai-interpret-layout-gui.slow.test.ts. One criterion for "the
// numbers are not covered": every number cell ends left of the open ✦ panel and inside the viewport.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

/** D947 ①: from this viewport width the open panel takes its width out of the content. */
export const YIELD_FROM = 1180;

const left = (target: Locator) =>
  target.evaluate((element) => element.getBoundingClientRect().left);
const right = (target: Locator) =>
  target.evaluate((element) => element.getBoundingClientRect().right);
export const mainRight = (page: Page) => right(page.locator("main"));

/** The criterion: each `.num` cell in `scope` ends at or before the panel and inside the viewport. */
export async function expectClear(scope: Locator, panel: Locator, name: string) {
  const edge = await left(panel);
  const { rights, viewport } = await scope.evaluate((element) => ({
    rights: [...element.querySelectorAll(".num")].map((cell) => cell.getBoundingClientRect().right),
    viewport: window.innerWidth,
  }));
  assert.ok(rights.length > 0, `${name}: has number cells`);
  const worst = Math.max(...rights);
  assert.ok(worst <= edge, `${name}: a number cell ends at ${worst}, the panel starts at ${edge}`);
  assert.ok(worst <= viewport, `${name}: a number cell ends at ${worst}, past ${viewport}`);
}

/**
 * MA-8's comparison: its frame ends at the panel; if the frame scrolls sideways, it is scrolled to
 * the far right first, then the method and difference columns meet the criterion.
 */
export async function expectFrameClear(frame: Locator, panel: Locator) {
  const edge = await left(panel);
  const frameRight = await right(frame);
  assert.ok(frameRight <= edge, `the frame ends at ${frameRight}, the panel starts at ${edge}`);
  await frame.evaluate((element) => {
    if (element.scrollWidth > element.clientWidth) element.scrollLeft = element.scrollWidth;
  });
  await expectClear(frame, panel, "MA-8 comparison");
}

/** Neither the page nor `main` scrolls sideways. */
export async function expectNoOverflow(page: Page, name: string) {
  const widths = await page.evaluate(() => {
    const main = document.querySelector("main") as HTMLElement;
    const root = document.documentElement;
    return { page: root.scrollWidth, viewport: window.innerWidth, main: main.scrollWidth };
  });
  const client = await page.locator("main").evaluate((element) => element.clientWidth);
  assert.ok(widths.page <= widths.viewport, `${name}: page overflow ${JSON.stringify(widths)}`);
  assert.ok(widths.main <= client, `${name}: main overflow ${widths.main} > ${client}`);
}

/** Below YIELD_FROM the panel still covers the content, as before; at 390 px it fills the width. */
export async function expectOverlay(page: Page, panel: Locator, width: number) {
  const edge = await left(panel);
  const content = await mainRight(page);
  assert.ok(edge < content, `${width} px: the panel (${edge}) covers main (ends ${content})`);
  if (width > 760) return;
  const panelWidth = await panel.evaluate((element) => element.getBoundingClientRect().width);
  assert.equal(panelWidth, width, `${width} px: the panel fills the viewport`);
}

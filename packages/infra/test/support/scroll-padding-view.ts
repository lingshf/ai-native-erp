// S75 ① (D1284): page geometry checks for the scroll-padding GUI test — who scrolls, where a target
// lands against the sticky app bar, and whether any sticky or fixed element covers it.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

export const topOf = (target: Locator) =>
  target.evaluate((element) => element.getBoundingClientRect().top);

/** The app bar height the page itself computes, so no test hard-codes 48 or 96. */
export const appbarHeight = (page: Page) =>
  page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--appbar-h")),
  );

/**
 * Reviewer N1: the document root is the vertical scroller and the page is taller than three
 * viewports; `main` (overflow-x: auto) does not scroll vertically itself.
 */
export async function expectRootScrolls(page: Page, name: string) {
  const [height, viewport, main, mainClient] = await page.evaluate(() => {
    const main = document.querySelector("main") as HTMLElement;
    return [
      document.documentElement.scrollHeight,
      innerHeight,
      main.scrollHeight,
      main.clientHeight,
    ];
  });
  console.info(
    `scroll-padding ${name}: page ${height}, viewport ${viewport}, main ${main}/${mainClient}`,
  );
  assert.ok(height > 3 * viewport, `${name}: page shorter than three viewports`);
  assert.ok(main <= mainClient + 1, `${name}: main scrolls vertically`);
}

/**
 * Scrolls up from the bottom until `target`'s top meets the viewport's, under the app bar.
 * Without scroll-padding Chrome counts this covered target as visible and does not scroll it.
 */
export async function tuckUnderAppbar(page: Page, target: Locator, name: string) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await target.evaluate((element) => window.scrollBy(0, element.getBoundingClientRect().top));
  const top = await topOf(target);
  assert.ok(Math.abs(top) <= 1, `${name}: the target's top is ${top} after scrolling, not 0`);
}

/**
 * D1284 (s4, s7, s8): scrollIntoView({ block: "start" }) stops `target` at the app bar. Reviewer
 * N2: first checks the page can scroll far enough that the browser's max scroll cannot clamp it.
 */
export async function scrollToAppbar(page: Page, target: Locator, name: string) {
  const appbar = await appbarHeight(page);
  const room = await target.evaluate((element, inset) => {
    const top = element.getBoundingClientRect().top + scrollY;
    return document.documentElement.scrollHeight - innerHeight - (top - inset);
  }, appbar);
  assert.ok(room >= 0, `${name}: the target cannot scroll to the app bar (room ${room})`);
  await target.evaluate((element) => element.scrollIntoView({ block: "start" }));
  const top = await topOf(target);
  assert.ok(Math.abs(top - appbar) <= 1, `${name}: target top ${top}, app bar ${appbar}`);
}

/** D1301: the sidebar's computed `position` — static up to 760 px, sticky from 761 px. */
export async function expectSidebarPosition(page: Page, expected: string, name: string) {
  const position = await page.locator(".sidebar").evaluate((element) => {
    return getComputedStyle(element).position;
  });
  assert.equal(position, expected, `${name}: sidebar position`);
}

/** D1286 evidence, recorded only: the nav band's height at this width. */
export async function logNavBand(page: Page, name: string) {
  const height = await page.locator(".sidebar").evaluate((element) => {
    return element.getBoundingClientRect().height;
  });
  console.info(`scroll-padding ${name}: nav band ${height} px`);
}

/** D1284 ⑦, D1301: no sticky or fixed element except `target`'s ancestors intersects it. */
export async function expectUnobscured(target: Locator, name: string) {
  const covering = await target.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return [...document.querySelectorAll("*")].flatMap((other) => {
      const { position } = getComputedStyle(other);
      if (position !== "sticky" && position !== "fixed") return [];
      if (other.contains(element)) return [];
      const r = other.getBoundingClientRect();
      const overlaps =
        r.left < box.right && box.left < r.right && r.top < box.bottom && box.top < r.bottom;
      return overlaps ? [`${other.tagName}.${other.className} ${JSON.stringify(r)}`] : [];
    });
  });
  assert.deepEqual(covering, [], `${name}: covered by a sticky or fixed element`);
}

/** D1284 evidence: where `selector` lands against the nav (`.sidebar`). */
export async function logNavGap(page: Page, selector: string, name: string) {
  const [target, nav] = await page.evaluate(
    (s) => [s, ".sidebar"].map((one) => document.querySelector(one)?.getBoundingClientRect()),
    selector,
  );
  console.info(`scroll-padding ${name}: target top ${target?.top}, nav bottom ${nav?.bottom}`);
}

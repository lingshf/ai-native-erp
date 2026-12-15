// UI-16 (D996): the app bar's "✦ Ask AI" button keeps one line, and a long brand title or company
// name gives way with an ellipsis instead. Shared by appbar-layout-gui.slow.test.ts.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";

/** D968: from 1024 px the bar shows the button's text; narrower, only "✦". */
export const FULL_FROM = 1024;

/**
 * The bar's ✦ button, found by name since the favourite toggle shares its look (NAV-01d): whether
 * its text span is visually hidden (D968's 1 px clip), whether the shown content sits on one line
 * (every text box overlaps one horizontal band), and its size against the language select, which
 * shares its look (D851) and so is the baseline height.
 */
const askFacts = (ask: Locator) =>
  ask.evaluate((button) => {
    const span = button.querySelector("span") as HTMLElement;
    const { clipPath, width } = getComputedStyle(span);
    const hidden = clipPath !== "none";
    const boxes: DOMRect[] = [];
    for (const node of button.childNodes) {
      if (node === span && hidden) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      boxes.push(...[...range.getClientRects()].filter((rect) => rect.width > 0));
    }
    const top = Math.max(...boxes.map((rect) => rect.top));
    const bottom = Math.min(...boxes.map((rect) => rect.bottom));
    const own = button.getBoundingClientRect();
    const text = span.getBoundingClientRect();
    const select = document.querySelector("#workspace-language") as HTMLElement;
    return {
      hidden,
      clipPath,
      width,
      oneLine: boxes.length > 0 && top < bottom,
      spanRects: span.getClientRects().length,
      spanInside: text.left >= own.left && text.right <= own.right,
      scroll: button.scrollWidth,
      client: button.clientWidth,
      height: own.height,
      baseline: select.getBoundingClientRect().height,
    };
  });

/**
 * D996 ①/③: the button is named "✦ <ask>" and is as tall as the baseline control, its content on
 * one line. In the full bar its text is laid out on one line inside it, uncut (an inline span has
 * no scroll width, so "uncut" is the button not scrolling and the span ending inside it); in the
 * compact bar the text stays visually hidden, as on base.
 */
export async function expectAskAiFits(page: Page, ask: string, width: number, name: string) {
  const named = page.locator(".appbar").getByRole("button", { name: `✦ ${ask}`, exact: true });
  assert.equal(await named.count(), 1, `${name}: ✦ ${ask}`);
  const ai = await askFacts(named);
  const facts = `${name}: ${JSON.stringify(ai)}`;
  assert.ok(ai.oneLine, `${facts}: the button's content wraps`);
  assert.equal(ai.height, ai.baseline, `${facts}: the button's height`);
  if (width < FULL_FROM) {
    assert.ok(ai.hidden && ai.width === "1px", `${facts}: compact text is not visually hidden`);
    return;
  }
  assert.equal(ai.hidden, false, `${facts}: the text is hidden`);
  assert.equal(ai.spanRects, 1, `${facts}: the text wraps`);
  assert.ok(ai.scroll <= ai.client, `${facts}: the button scrolls`);
  assert.ok(ai.spanInside, `${facts}: the text ends outside the button`);
}

/**
 * D996 ②: the app bar company select is titled with the full company, and where the bar is short
 * of room the title or that select is cut, each cut one with an ellipsis. The select's text width
 * is measured on a probe with the select's font, as a native select reports no scroll width.
 */
export async function expectNamesEllipsized(page: Page, full: string, name: string) {
  const fit = await page.evaluate(() => {
    const title = document.querySelector(".appbar h1") as HTMLElement;
    const select = document.querySelector("#workspace-company") as HTMLSelectElement;
    const probe = document.createElement("span");
    probe.style.cssText = "position: absolute; visibility: hidden; white-space: pre";
    probe.style.font = getComputedStyle(select).font;
    probe.textContent = select.selectedOptions[0]?.textContent ?? "";
    document.body.append(probe);
    const textWidth = probe.getBoundingClientRect().width;
    probe.remove();
    return {
      selectTitle: select.title,
      selectOverflow: getComputedStyle(select).textOverflow,
      selectCut: textWidth > select.clientWidth,
      titleOverflow: getComputedStyle(title).textOverflow,
      titleCut: title.scrollWidth > title.clientWidth,
    };
  });
  const facts = `${name}: ${JSON.stringify(fit)}`;
  assert.equal(fit.selectTitle, full, `${facts}: the company select's title`);
  assert.ok(fit.selectCut || fit.titleCut, `${facts}: nothing gave way`);
  assert.equal(fit.selectOverflow, "ellipsis", `${facts}: the company is cut without an ellipsis`);
  assert.equal(fit.titleOverflow, "ellipsis", `${facts}: the title is cut without an ellipsis`);
}

/** D996: at ≤ 760 px the company select keeps its pre-UI-16 cut (clipped, no ellipsis) and its title. */
export async function expectNarrowCompanyUnchanged(page: Page, full: string, name: string) {
  const select = page.locator("#workspace-company");
  const fit = await select.evaluate((el) => ({
    overflow: getComputedStyle(el).textOverflow,
    title: (el as HTMLSelectElement).title,
  }));
  const facts = `${name}: ${JSON.stringify(fit)}`;
  assert.equal(fit.overflow, "clip", `${facts}: the narrow company select's text changed`);
  assert.equal(fit.title, full, `${facts}: the company select's title`);
}

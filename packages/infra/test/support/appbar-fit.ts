// UI-16 (D996): the app bar's "✦ Ask AI" button keeps one line, and a long brand title or company
// name gives way with an ellipsis instead. D1279 adds the narrow bar: whole preference values, an
// ellipsized company and two rows up to 679 px (D1281). Shared by appbar-layout-gui.slow.test.ts.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expectAppbarFits, expectNoOverflow } from "./ai-interpret-layout.ts";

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

/** D1279 ② / D1281: up to this width the app bar has two rows. */
export const TWO_ROWS_UP_TO = 679;

/**
 * D1279 ① / ④ (superseding D996's "≤ 760 px unchanged"): at every width the company select cuts
 * its text with an ellipsis, and its title and selected option keep the full company.
 */
export async function expectCompanyEllipsized(page: Page, full: string, name: string) {
  const fit = await page.locator("#workspace-company").evaluate((element) => {
    const select = element as HTMLSelectElement;
    return {
      overflow: getComputedStyle(select).textOverflow,
      title: select.title,
      selected: select.selectedOptions[0]?.textContent ?? "",
    };
  });
  const facts = `${name}: ${JSON.stringify(fit)}`;
  assert.equal(fit.overflow, "ellipsis", `${facts}: the company is cut without an ellipsis`);
  assert.equal(fit.title, full, `${facts}: the company select's title`);
  assert.equal(fit.selected, full, `${facts}: the selected company`);
}

/**
 * D1279 ① (max-content clone criterion, D1279 ⑤): the language and theme selects are at least as
 * wide as a clone of each without width constraints, less 1 px, so their current values show in
 * full. A native select reports no scroll width, hence the clone.
 */
export async function expectPrefsUnclipped(page: Page, name: string) {
  const widths = await page.evaluate(() =>
    ["workspace-language", "workspace-theme"].map((id) => {
      const select = document.getElementById(id) as HTMLSelectElement;
      const clone = select.cloneNode(true) as HTMLSelectElement;
      clone.removeAttribute("id");
      clone.style.cssText =
        "position: absolute; visibility: hidden; width: max-content; min-width: 0; max-width: none";
      select.parentElement?.append(clone);
      const natural = clone.getBoundingClientRect().width;
      clone.remove();
      return { id, width: select.getBoundingClientRect().width, natural };
    }),
  );
  const cut = widths.filter(({ width, natural }) => width < natural - 1);
  assert.deepEqual(cut, [], `${name}: preference selects narrower than their values`);
}

/**
 * D1279 ②: the page does not overflow, the bar is `--appbar-h` = 96 px tall, and the preference
 * group sits on the second row (top at or below ✦'s bottom; ✦ is on every page) flush right.
 */
export async function expectTwoRowAppbar(page: Page, name: string) {
  await expectNoOverflow(page, name);
  const bar = await page.locator(".appbar").evaluate((element) => {
    const box = element.getBoundingClientRect();
    const ask = [...element.querySelectorAll(".appbar-ai")].at(-1) as HTMLElement;
    const prefs = (element.querySelector(".appbar-prefs") as HTMLElement).getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      height: box.height,
      expected: Number.parseFloat(style.getPropertyValue("--appbar-h")),
      askBottom: ask.getBoundingClientRect().bottom,
      prefsTop: prefs.top,
      prefsRight: prefs.right,
      contentRight: box.right - Number.parseFloat(style.paddingRight),
    };
  });
  const facts = `${name}: ${JSON.stringify(bar)}`;
  assert.equal(bar.expected, 96, `${facts}: --appbar-h`);
  assert.ok(Math.abs(bar.height - bar.expected) < 0.5, `${facts}: the app bar's height`);
  assert.ok(bar.prefsTop >= bar.askBottom, `${facts}: the preferences are not on the second row`);
  assert.ok(
    Math.abs(bar.prefsRight - bar.contentRight) <= 1,
    `${facts}: preferences not flush right`,
  );
}

/**
 * D1279 at ≤ 760 px with a long company selected: two rows up to TWO_ROWS_UP_TO, else one row
 * 48 px tall with the company at least COMPANY_MIN (`expectAppbarFits`); either way the company
 * is ellipsized and the preference values are whole.
 */
export async function expectNarrowAppbar(page: Page, width: number, full: string, name: string) {
  if (width <= TWO_ROWS_UP_TO) await expectTwoRowAppbar(page, name);
  else {
    await expectAppbarFits(page, name);
    const height = await page
      .locator(".appbar")
      .evaluate((element) => getComputedStyle(element).getPropertyValue("--appbar-h").trim());
    assert.equal(height, "48px", `${name}: the one-row --appbar-h`);
  }
  await expectCompanyEllipsized(page, full, name);
  await expectPrefsUnclipped(page, name);
}

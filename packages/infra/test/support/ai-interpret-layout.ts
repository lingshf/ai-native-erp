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

/**
 * The criterion: each number cell (`.num` unless the page marks them otherwise) in `scope` ends at
 * or before the panel and inside the viewport.
 */
export async function expectClear(scope: Locator, panel: Locator, name: string, cells = ".num") {
  const edge = await left(panel);
  const { rights, viewport } = await scope.evaluate(
    (element, selector) => ({
      rights: [...element.querySelectorAll(selector)].map(
        (cell) => cell.getBoundingClientRect().right,
      ),
      viewport: window.innerWidth,
    }),
    cells,
  );
  assert.ok(rights.length > 0, `${name}: has number cells`);
  const worst = Math.max(...rights);
  assert.ok(worst <= edge, `${name}: a number cell ends at ${worst}, the panel starts at ${edge}`);
  assert.ok(worst <= viewport, `${name}: a number cell ends at ${worst}, past ${viewport}`);
}

/**
 * MA-8's comparison: its frame ends at the panel; if the frame scrolls sideways, it is scrolled to
 * the far right first, then the method and difference columns meet the criterion.
 */
export async function expectFrameClear(
  frame: Locator,
  panel: Locator,
  { name = "MA-8 comparison", cells = ".num" } = {},
) {
  const edge = await left(panel);
  const frameRight = await right(frame);
  assert.ok(frameRight <= edge, `the frame ends at ${frameRight}, the panel starts at ${edge}`);
  await frame.evaluate((element) => {
    if (element.scrollWidth > element.clientWidth) element.scrollLeft = element.scrollWidth;
  });
  await expectClear(frame, panel, name, cells);
}

/**
 * #1058: `expectClear` without scrolling. Each number cell in `scope` also ends inside its
 * `.grid-wrap` as laid out, so a column that only a sideways scroll would reveal fails.
 */
export async function expectInView(scope: Locator, panel: Locator, name: string, cells = ".num") {
  const hidden = await scope.evaluate(
    (element, selector) =>
      [...element.querySelectorAll(selector)].flatMap((cell) => {
        const frame = cell.closest(".grid-wrap");
        if (!frame) return [];
        const end = frame.getBoundingClientRect().left + frame.clientLeft + frame.clientWidth;
        const { right } = cell.getBoundingClientRect();
        return right > end + 0.5
          ? [`${cell.textContent} ends at ${right}, its frame at ${end}`]
          : [];
      }),
    cells,
  );
  assert.deepEqual(hidden, [], `${name}: number cells cut by their frame`);
  await expectClear(scope, panel, name, cells);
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

// ---- UI-22 (D1270): the panel title and Collapse stay put; only the body below them scrolls ----

/**
 * The title and Collapse lie below the app bar and inside the viewport, neither is cut, and the
 * panel itself does not scroll (its body does).
 */
export async function expectPanelChrome(panel: Locator, name: string) {
  const { count, misplaced, scrolls } = await panel.evaluate((aside) => {
    const appBar = Number.parseFloat(getComputedStyle(aside).getPropertyValue("--appbar-h"));
    const parts = [...aside.querySelectorAll("#ai-interpret-title, :scope > header > button")];
    return {
      count: parts.length,
      misplaced: parts.flatMap((part) => {
        const { top, bottom, left, right } = part.getBoundingClientRect();
        const outside = top < appBar || bottom > innerHeight || left < 0 || right > innerWidth;
        const cut = part.scrollWidth > part.clientWidth + 1;
        return outside || cut
          ? [`"${part.textContent}" at ${JSON.stringify({ top, bottom, left, right })}, cut ${cut}`]
          : [];
      }),
      scrolls: aside.scrollHeight > aside.clientHeight + 1,
    };
  });
  assert.equal(count, 2, `${name}: the panel has a title and Collapse`);
  assert.deepEqual(misplaced, [], `${name}: title or Collapse outside the viewport or cut`);
  assert.equal(scrolls, false, `${name}: the panel itself scrolls`);
}

/**
 * The answer can be scrolled, within the panel body, to show its last line and then its first;
 * the title and Collapse stay in view either way.
 */
export async function expectAnswerReachable(panel: Locator, name: string) {
  for (const block of ["end", "start"] as const) {
    const { inView, at } = await panel.evaluate((aside, block) => {
      const body = aside.querySelector(".ai-interpret-body") as HTMLElement;
      const answer = body.querySelector(".ai-interpret-answer") as HTMLElement;
      answer.scrollIntoView({ block });
      const top = body.getBoundingClientRect().top + body.clientTop;
      const bottom = Math.min(top + body.clientHeight, innerHeight);
      const rect = answer.getBoundingClientRect();
      return block === "end"
        ? { inView: rect.bottom <= bottom + 0.5, at: `${rect.bottom} > ${bottom}` }
        : { inView: rect.top >= top - 0.5, at: `${rect.top} < ${top}` };
    }, block);
    assert.ok(inView, `${name}: the answer's ${block} is out of view (${at})`);
    await expectPanelChrome(panel, `${name}, answer scrolled to its ${block}`);
  }
}

// ---- LAYOUT-01 (D968): the app bar fits the viewport and keeps the current company readable ----

/** D968 ②: from 761 to 1179 px the current company select keeps at least this width. */
export const COMPANY_MIN = 120;

/** AC1's widths: page, app bar, preference group, company, first ratio table and its container. */
export const appbarWidths = (page: Page) =>
  page.evaluate(() => {
    const width = (selector: string) => document.querySelector(selector)?.scrollWidth ?? null;
    const box = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().width ?? null;
    return {
      viewport: window.innerWidth,
      page: document.documentElement.scrollWidth,
      appbar: width(".appbar"),
      prefs: box(".appbar-prefs"),
      company: box("#workspace-company"),
      table: width("table.grid"),
      tableWrap: box(".grid-wrap"),
    };
  });

/**
 * D968's criterion: `expectNoOverflow`, and the app bar neither scrolls nor ends past the viewport,
 * keeps the one-line height `--appbar-h`, and leaves the company select at least COMPANY_MIN wide.
 */
export async function expectAppbarFits(page: Page, name: string) {
  await expectNoOverflow(page, name);
  const bar = await page.locator(".appbar").evaluate((element) => {
    const company = document.querySelector("#workspace-company");
    const wrap = document.querySelector(".appbar-company");
    return {
      scroll: element.scrollWidth,
      client: element.clientWidth,
      right: element.getBoundingClientRect().right,
      height: element.getBoundingClientRect().height,
      expected: Number.parseFloat(getComputedStyle(element).getPropertyValue("--appbar-h")),
      viewport: window.innerWidth,
      company: company?.getBoundingClientRect().width ?? 0,
      companyOverflow: (wrap?.scrollWidth ?? 0) - (wrap?.clientWidth ?? 0),
    };
  });
  const facts = `${name}: ${JSON.stringify(bar)}`;
  assert.ok(bar.scroll <= bar.client, `${facts}: the app bar scrolls`);
  assert.ok(bar.right <= bar.viewport, `${facts}: the app bar ends past the viewport`);
  assert.ok(Math.abs(bar.height - bar.expected) < 0.5, `${facts}: the app bar wrapped`);
  assert.ok(bar.company >= COMPANY_MIN, `${facts}: the company is narrower than ${COMPANY_MIN}`);
  assert.ok(bar.companyOverflow <= 1, `${facts}: the company spills out of its box`);
}

/**
 * D968 ③ at 1024 px and wider: the language, theme and teaching text labels are laid out, not
 * merely named; `toBeVisible()` would pass a `clip-path: inset(50%)` label, so the box is checked.
 */
export async function expectLabelsShown(page: Page, name: string) {
  const labels = page.locator(
    ".appbar-prefs label:not(.checkbox-label), .appbar-prefs .checkbox-label > span",
  );
  const boxes = await labels.evaluateAll((elements) =>
    elements.map((element) => {
      const { clipPath, position } = getComputedStyle(element);
      const { left, right, width, height } = element.getBoundingClientRect();
      const { scrollWidth, clientWidth, textContent } = element;
      return {
        textContent,
        clipPath,
        position,
        left,
        right,
        width,
        height,
        scrollWidth,
        clientWidth,
      };
    }),
  );
  assert.equal(boxes.length, 3, `${name}: three preference labels`);
  const viewport = page.viewportSize()?.width ?? 0;
  for (const box of boxes) {
    const facts = `${name}: ${JSON.stringify(box)}`;
    assert.equal(box.clipPath, "none", `${facts}: clipped`);
    assert.notEqual(box.position, "absolute", `${facts}: taken out of the layout`);
    assert.ok(box.width > 1 && box.height > 1, `${facts}: collapsed`);
    assert.ok(box.scrollWidth <= box.clientWidth + 1, `${facts}: its text is cut`);
    assert.ok(box.left >= 0 && box.right <= viewport, `${facts}: outside the viewport`);
  }
}

/**
 * D968 ⑤: a ratio table wider than its `.grid-wrap` scrolls inside it (scrolling moves the wrap and
 * the page still fits); a table that fits ends inside `main`'s content box.
 */
export async function expectTableContained(page: Page, table: Locator, name: string) {
  const fit = await table.evaluate((element) => {
    const wrap = element.closest(".grid-wrap") as HTMLElement;
    const main = document.querySelector("main") as HTMLElement;
    const content =
      main.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(main).paddingRight);
    return {
      scroll: wrap.scrollWidth,
      client: wrap.clientWidth,
      right: element.getBoundingClientRect().right,
      content,
    };
  });
  if (fit.scroll <= fit.client) {
    assert.ok(fit.right <= fit.content + 0.5, `${name}: ${JSON.stringify(fit)}: past main`);
    return;
  }
  const scrolled = await table.evaluate((element) => {
    const wrap = element.closest(".grid-wrap") as HTMLElement;
    wrap.scrollLeft = wrap.scrollWidth;
    return wrap.scrollLeft;
  });
  assert.ok(scrolled > 0, `${name}: ${JSON.stringify(fit)}: the wrap does not scroll`);
  await expectNoOverflow(page, `${name} scrolled`);
  await table.evaluate((element) => {
    (element.closest(".grid-wrap") as HTMLElement).scrollLeft = 0;
  });
}

import { HEIGHT, WAIT_MS, WIDTH } from "./config.mjs";
import { L } from "./labels.mjs";
import { REVEAL_MARGIN, placementProblem, tableRevealPlan } from "../screen.mjs";

export const rowCount = (page, selector) => page.locator(selector).count();

export const GENERIC_AMOUNT = /\d{1,3}(?:,\d{3})*\.\d\d/u;

export const MONEY_TOKEN = /(?<![\d.,])\d{1,3}(?:,\d{3})*\.\d\d(?![\d,]|\.\d)/gu;

export const MINUS = (value) =>
  new RegExp(`(?<![\\d.,])[-\\u2212]${value.replace(/[.]/gu, "\\.")}(?!\\d|,\\d|\\.\\d)`, "u");

/** Only a Playwright timeout (the element came and went while the catalogue reloaded) is "not ready yet"; any other error (closed page, bad selector, detached context) is thrown as it is. */
export function recoverable(fallback) {
  return (error) => {
    if (error?.name === "TimeoutError") return fallback;
    throw error;
  };
}

/** Polls every 100 ms; the loading text must be absent on every poll for HOLD_MS (a loading state restarts the clock), else fail after WAIT_MS. */
export async function noLoadingStable(page, name) {
  const HOLD_MS = 1_000;
  const deadline = Date.now() + WAIT_MS;
  let since = null;
  while (Date.now() < deadline) {
    if ((await page.getByText(/正在加载|Loading/u).count()) === 0) {
      since ??= Date.now();
      if (Date.now() - since >= HOLD_MS) return;
    } else since = null;
    await page.waitForTimeout(100);
  }
  throw new Error(`assertion failed: ${name}: loading state did not stay away for ${HOLD_MS} ms within ${WAIT_MS} ms`);
}

/** True if a demo-AI badge is fully inside the current viewport. */
export function badgeInViewport(page, combo, width = WIDTH) {
  return page.getByText(L.badge[combo.lang]).evaluateAll(
    (els, size) =>
      els.some((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          getComputedStyle(el).visibility !== "hidden" &&
          r.top >= 0 &&
          r.left >= 0 &&
          r.bottom <= size.h &&
          r.right <= size.w
        );
      }),
    { w: width, h: page.viewportSize().height },
  );
}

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

/**
 * Scrolls the page (and every scroll container around the element) so the element's bottom edge sits REVEAL_MARGIN px above the
 * viewport bottom: the heading and figures above it come into view with it. The ✦ panel is position: fixed, so it stays on screen.
 * The scenes assert the result with mustBeOnScreen; nothing here loosens that check.
 */
export async function revealBottom(page, locator) {
  await locator.last().waitFor({ state: "visible" });
  await locator.last().evaluate((element, margin) => {
    element.style.scrollMarginBottom = `${margin}px`;
    element.scrollIntoView({ block: "end", behavior: "instant" });
    element.style.scrollMarginBottom = "";
  }, REVEAL_MARGIN);
  await page.waitForTimeout(200);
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

// ---- v0.37.0 calculators (scenes 37-42, FA-15..FA-20): opened from the catalogue link like 32-34; the figures come from packages/core/src/textbook/fa15..fa20 and the demo-AI tests ----

/** The page's formatted amount ("1,000,000.00"), not part of a longer number. */
export function money(value) {
  return new RegExp(`(?<![\\d.,])${value.replace(/[.]/gu, "\\.")}(?!\\d|,\\d|\\.\\d)`, "u");
}

/** The answer's unformatted amount ("1000000.00"): optional thousands commas, a ".00" tail optional. */
export function plain(value) {
  const [whole, fraction = ""] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/gu, ",?");
  const tail = fraction === "00" || fraction === "" ? "(?:\\.00)?" : `\\.${fraction}`;
  return new RegExp(`(?<![\\d.,])${grouped}${tail}(?!\\d|[.,]\\d)`, "u");
}

/** A check for `also`: each figure sits in the text of the first element matching `selector`; the layout of that element is logged, not asserted. */
export function regionFigures(selector, what, figures, { every = false } = {}) {
  return async (page, _combo, tag) => {
    const region = page.locator(selector).first();
    await region.waitFor();
    // `every`: the page carries several matching summaries; the figures may sit in any of them.
    const text = every ? (await page.locator(selector).allInnerTexts()).join(" ") : await region.innerText();
    for (const figure of figures) must(figure.test(text), `${tag} ${what} does not carry ${figure}: ${text}`);
  };
}

/** Runs several `also` checks one after the other. */
export function allOf(...checks) {
  return async (page, combo, tag) => {
    for (const check of checks) await check(page, combo, tag);
  };
}

export function rowsOf(selector, what, count) {
  return async (page, _combo, tag) => {
    const rows = await page.locator(`${selector} tbody tr`).count();
    must(rows === count, `${tag} ${what} shows ${rows} rows, not ${count}`);
  };
}

/** A row's ✦ is blocked when it carries aria-disabled="true" (InterpretButton `blocked`); the others may be pressed. */
export async function mustBlocked(locator, blocked, what) {
  const value = await locator.getAttribute("aria-disabled");
  must((value === "true") === blocked, `${what}: aria-disabled is ${value}, expected ${blocked ? "true" : "absent"}`);
}

// ---- v0.44.0 scenes 76-89: selectors, labels and figures from packages/web/src and the FG26 / FG27 task books; proven only by the gate-2 real-browser rehearsal ----
// Every wait is on an explicit text or state condition (until / waitFor with a filter), never a fixed sleep (Gate 2 lessons of v0.41.0-v0.42.0).

/** Polls every 100 ms until `check` holds; a Playwright timeout inside the check counts as "not yet". */
export async function until(page, check, what) {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    if (await check().catch(recoverable(false))) return;
    await page.waitForTimeout(100);
  }
  throw new Error(`assertion failed: ${what} did not hold within ${WAIT_MS} ms`);
}

export const textOf = (locator) => locator.innerText({ timeout: 1000 }).catch(recoverable(""));

export const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** Sizes the viewport to the lowest of `parts` (scene-local, like scenes 67 and 71b) so the whole result sits in one frame. */
export async function fitViewport(page, parts, what) {
  await page.evaluate(() => window.scrollTo(0, 0));
  let bottom = 0;
  for (const part of parts) {
    const box = await part.boundingBox();
    must(box !== null, `${what}: a scene part has no box`);
    bottom = Math.max(bottom, Math.ceil(box.y + box.height));
  }
  await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, bottom + 60) });
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** The figures each sit in the text of the results element; a missing one names the scene. */
export const resultFigures = (results, what, figures) => async (page, _combo, tag) => {
  const text = await results(page).innerText();
  for (const figure of figures) must(text.includes(figure), `${tag} ${what} does not carry ${figure}: ${text}`);
};

// TAX-04 evidence capture (D446 exception; not product or CI code). Real Chrome. Acceptance 1
// (TAX-AC-18): zh/en × red/green × teaching on/off at 1440 and 390 wide; every wireframe section
// shows, and the teaching tip shows exactly when teaching is on. R3 dialog: the cancel dialog opens
// with the focus on its Cancel button and Esc closes it and returns the focus to the trigger. The
// page's own modal is not a native dialog, so each step declares no native dialogs (D678).
// Usage: node capture-tax04.mjs <address> <outDir> <yyyy-mm-dd>   (cwd = app worktree)
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { watchDialogs } from "../../../scripts/r3/dialogs.mjs";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out, day] = process.argv.slice(2);
if (!base || !out || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) {
  throw new Error("usage: capture-tax04.mjs <address> <outDir> <day>");
}
const WAIT_MS = 15_000;
const HEIGHTS = { 1440: 900, 390: 844 };
const SECTIONS = ["settings", "position", "settle", "payment", "history"];
const CANCEL_TRIGGER = "section[aria-labelledby='tax-history-title'] tbody button";
const COMBOS = ["zh", "en"].flatMap((lang) =>
  ["red", "green"].flatMap((theme) =>
    [true, false].flatMap((teaching) =>
      [1440, 390].map((width) => ({ lang, theme, teaching, width })),
    ),
  ),
);

/** @typedef {{ lang: string, theme: string, teaching: boolean, width: 1440 | 390 }} Combo */
/** @typedef {import("playwright").Page} Page */
/** @typedef {ReturnType<typeof watchDialogs>} Dialogs */
/** @typedef {{ page: Page, dialogs: Dialogs, combo: Combo, tag: string }} Scene */

const log = [];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-teaching-${combo.teaching ? "on" : "off"}-${combo.width}`;
    await inPage(combo, tag, wireframe);
    if (combo.teaching && combo.width === 1440) await inPage(combo, tag, cancelDialog);
  }
} finally {
  await browser.close();
  await writeFile(join(out, "capture-log.json"), JSON.stringify({ day, log }, null, 2));
}
console.log(`capture done shots=${log.filter((entry) => entry.shot).length}`);

/**
 * Runs one scene on a fresh page whose only dialog listener is the step watcher; closing the
 * watcher reports dialogs that opened outside a step.
 * @param {Combo} combo
 * @param {string} tag
 * @param {(scene: Scene) => Promise<void>} scene
 */
async function inPage(combo, tag, scene) {
  const viewport = { width: combo.width, height: HEIGHTS[combo.width] };
  const context = await browser.newContext({ viewport });
  try {
    await context.addInitScript(
      (value) => window.localStorage.setItem("erp.workspace.preferences.v1", value),
      JSON.stringify({ language: combo.lang, theme: combo.theme, teaching: combo.teaching }),
    );
    const page = await context.newPage();
    const dialogs = watchDialogs(page);
    const pageErrors = [];
    try {
      page.setDefaultTimeout(WAIT_MS);
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      await scene({ page, dialogs, combo, tag });
      must(pageErrors.length === 0, `${tag} ${scene.name}: ${JSON.stringify(pageErrors)}`);
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}

/**
 * Every wireframe section is visible; the teaching tip shows exactly when teaching is on.
 * @param {Scene} scene
 */
async function wireframe({ page, combo, tag }) {
  await openPage(page);
  for (const section of SECTIONS) {
    const visible = await page.locator(`#tax-${section}-title`).isVisible();
    must(visible, `${tag} section ${section} is not visible`);
  }
  const tips = await page.locator(".page .teaching-tip").count();
  must(tips === (combo.teaching ? 1 : 0), `${tag} teaching tips ${tips}`);
  log.push({ scene: `${tag} wireframe`, sections: SECTIONS, teachingTips: tips });
  await shoot(page, combo, `01-page-${tag}`);
}

/**
 * Opens the cancel dialog on the latest event: the focus starts on its Cancel button; Esc closes
 * it and the focus returns to the trigger.
 * @param {Scene} scene
 */
async function cancelDialog({ page, dialogs, combo, tag }) {
  await openPage(page);
  const trigger = page.locator(CANCEL_TRIGGER);
  const seen = await dialogs.step("open the cancel dialog", () => trigger.click(), []);
  await page.getByRole("dialog").waitFor();
  await expectFocus(page, "dialog[open] button.btn-secondary", `${tag} focus on open`);
  await shoot(page, combo, `02-cancel-dialog-${tag}`);
  const closed = await dialogs.step("Esc in the cancel dialog", () => escape(page), []);
  await expectFocus(page, CANCEL_TRIGGER, `${tag} focus after Esc`);
  log.push({ scene: `${tag} cancel dialog`, dialogs: [...seen, ...closed], focusReturned: true });
}

/** @param {Page} page */
async function escape(page) {
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
}

/** @param {Page} page */
async function openPage(page) {
  await page.goto(`${base}/#/tax-settlements?company=DEFAULT&period=${day.slice(0, 7)}`);
  await page.locator(`${CANCEL_TRIGGER}`).waitFor();
  // The panels load as separate lazy chunks; wait until every section has arrived.
  for (const section of SECTIONS) await page.locator(`#tax-${section}-title`).waitFor();
}

/**
 * Waits until the focused element matches the selector.
 * @param {Page} page
 * @param {string} selector
 * @param {string} what
 */
async function expectFocus(page, selector, what) {
  const ok = await page
    .waitForFunction((target) => document.activeElement?.matches(target) ?? false, selector)
    .then(
      () => true,
      () => false,
    );
  const focused = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120));
  must(ok, `${what}: focused ${focused}`);
}

/**
 * Screenshots the page after checking it shows the language, theme and width its name claims.
 * @param {Page} page
 * @param {Combo} combo
 * @param {string} name
 */
async function shoot(page, combo, name) {
  const shown = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    theme: document.querySelector(".workspace")?.getAttribute("data-theme"),
    width: window.innerWidth,
    hash: location.hash,
  }));
  const want = { lang: combo.lang, theme: combo.theme, width: combo.width };
  const wrong = Object.keys(want).filter((key) => shown[key] !== want[key]);
  must(wrong.length === 0, `${name}: page shows ${JSON.stringify(shown)}`);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
  log.push({ shot: `${name}.png`, ...shown, teaching: combo.teaching, at: new Date().toISOString() });
  console.log(`shot ${name}.png`);
}

/**
 * @param {unknown} ok
 * @param {string} message
 */
function must(ok, message) {
  if (!ok) throw new Error(message);
}

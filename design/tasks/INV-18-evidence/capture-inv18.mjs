// INV-18 evidence capture (D446 exception; not product or CI code). Real Chrome, 1440 wide,
// zh and en x red and green over the ledger seed-inv18.mjs built: count list (teaching on and off,
// asserted), entry grid with the surplus manual-cost column, detail, approve dialog (banner and
// acknowledgement, D823 summary, Tab order and wrap), reject dialog (Tab order and wrap), and the refused cancel of SC-000001 with its later invoices,
// credits and counts. No step expects a native dialog; scripts/r3/dialogs.mjs fails on any (D678).
// Usage: node capture-inv18.mjs <address> <outDir> <yyyy-mm-dd>   (cwd = app worktree)
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { watchDialogs } from "../../../scripts/r3/dialogs.mjs";
import { inventoryText } from "../../../packages/web/src/ui/inventory-labels.ts";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out, day] = process.argv.slice(2);
if (!base || !out || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) {
  throw new Error("usage: capture-inv18.mjs <address> <outDir> <day>");
}
const WIDTH = 1440;
const WAIT_MS = 15_000;
const COMBOS = [
  { lang: "zh", theme: "red" },
  { lang: "zh", theme: "green" },
  { lang: "en", theme: "red" },
  { lang: "en", theme: "green" },
];

/** @typedef {{ lang: "zh" | "en", theme: string }} Combo */
/** @typedef {import("playwright").Page} Page */
/** @typedef {{ page: Page, combo: Combo, tag: string, t: (key: string) => string }} Scene */

const log = [];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
    await inPage(combo, tag, true, listTeachingOn);
    await inPage(combo, tag, false, listTeachingOff);
    await inPage(combo, tag, true, entryGrid);
    await inPage(combo, tag, true, detailAndDialogs);
    await inPage(combo, tag, true, cancelRefused);
  }
} finally {
  await browser.close();
  await writeFile(join(out, "capture-log.json"), JSON.stringify({ day, log }, null, 2));
}
console.log(`capture done shots=${log.filter((entry) => entry.shot).length}`);

/**
 * Runs one scene on a fresh page with the given teaching preference; any native dialog or page
 * error fails it.
 * @param {Combo} combo
 * @param {string} tag
 * @param {boolean} teaching
 * @param {(scene: Scene) => Promise<void>} scene
 */
async function inPage(combo, tag, teaching, scene) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: 900 } });
  try {
    await context.addInitScript(
      (value) => window.localStorage.setItem("erp.workspace.preferences.v1", value),
      JSON.stringify({ language: combo.lang, theme: combo.theme, teaching }),
    );
    const page = await context.newPage();
    const dialogs = watchDialogs(page);
    const pageErrors = [];
    try {
      page.setDefaultTimeout(WAIT_MS);
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      await scene({ page, combo, tag, t: inventoryText(combo.lang) });
      must(pageErrors.length === 0, `${tag} ${scene.name}: ${JSON.stringify(pageErrors)}`);
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}

/** @param {Scene} scene */
async function listTeachingOn({ page, combo, tag, t }) {
  await openCounts(page, t);
  await expectTeaching(page, tag, t, true);
  for (const number of ["SC-000001", "SC-000002", "SC-000003", "SC-000004"]) await page.getByText(number).waitFor();
  await shoot(page, combo, `01-list-teaching-on-${tag}`);
}

/** @param {Scene} scene */
async function listTeachingOff({ page, combo, tag, t }) {
  await openCounts(page, t);
  await expectTeaching(page, tag, t, false);
  await shoot(page, combo, `02-list-teaching-off-${tag}`);
}

/** Load on hand, B counted over its 5 on hand: the surplus line asks for a manual cost. */
/** @param {Scene} scene */
async function entryGrid({ page, combo, tag, t }) {
  await openCounts(page, t);
  await button(page, t("inv.count.new")).click();
  await button(page, t("inv.count.loadOnHand")).click();
  await counted(page, t, "STOCK-A").fill("6");
  await counted(page, t, "STOCK-B").fill("7");
  const cost = page.getByLabel(`${t("inv.count.surplusCost")} STOCK-B`);
  await cost.fill("16.00");
  must(await page.getByLabel(`${t("inv.count.surplusCost")} STOCK-A`).isDisabled(), `${tag} shortage cost not disabled`);
  log.push({ scene: `${tag} entry`, surplusCost: await cost.inputValue() });
  await shoot(page, combo, `03-entry-grid-${tag}`);
}

/** Detail of the submitted SC-000003, then its approve and reject dialogs (both closed unconfirmed). */
/** @param {Scene} scene */
async function detailAndDialogs({ page, combo, tag, t }) {
  await openCount(page, t, "r3-pending", "SC-000003");
  await shoot(page, combo, `04-detail-${tag}`);

  await button(page, t("inv.count.approve")).click();
  const approve = page.getByRole("dialog");
  await approve.locator("#count-banner").waitFor();
  const cancel = t("inv.detail.close");
  await tabCycle(page, `${tag} approve`, ["checkbox", "count-accounting-date", cancel, t("inv.count.confirmApprove")]);
  const confirm = approve.getByRole("button", { name: t("inv.count.confirmApprove") });
  must((await confirm.getAttribute("aria-disabled")) === "true", `${tag} approve enabled before the acknowledgement`);
  await approve.getByLabel(t("inv.count.acknowledge")).check();
  await approve.locator("#count-summary").waitFor();
  await page.waitForFunction(
    (name) => [...document.querySelectorAll("dialog button")].some((b) => b.textContent === name && b.getAttribute("aria-disabled") === "false"),
    t("inv.count.confirmApprove"),
  );
  log.push({
    scene: `${tag} approve`,
    banner: await approve.locator("#count-banner").textContent(),
    summary: await approve.locator("#count-summary").textContent(),
  });
  await shoot(page, combo, `05-approve-dialog-${tag}`);
  await approve.getByRole("button", { name: t("inv.detail.close") }).click();
  await approve.waitFor({ state: "detached" });

  await button(page, t("inv.count.reject")).click();
  const reject = page.getByRole("dialog");
  await reject.locator("#count-reason").waitFor();
  await tabCycle(page, `${tag} reject`, ["count-reason", cancel, t("inv.count.confirmReject")]);
  await reject.locator("#count-reason").fill(combo.lang === "zh" ? "复盘数量不一致" : "Recount does not match");
  await shoot(page, combo, `06-reject-dialog-${tag}`);
  await reject.getByRole("button", { name: t("inv.detail.close") }).click();
  await reject.waitFor({ state: "detached" });
}

/** Cancel SC-000001: refused, listing the later invoice, return credit and SC-000002 (by id r3-later). */
/** @param {Scene} scene */
async function cancelRefused({ page, combo, tag, t }) {
  await openCount(page, t, "r3-first", "SC-000001");
  await button(page, t("inv.count.cancel")).click();
  await page.getByRole("dialog").waitFor();
  const alert = page.getByRole("alert").filter({ hasText: "r3-later" });
  for (const key of ["inv.inventory.laterInvoices", "inv.inventory.laterCredits", "inv.inventory.laterCounts"])
    await alert.getByText(t(key)).first().waitFor();
  await alert.getByRole("link", { name: "r3-later" }).waitFor();
  log.push({ scene: `${tag} cancel refused`, alert: await alert.textContent() });
  await shoot(page, combo, `07-cancel-refused-${tag}`);
}

/**
 * @param {Page} page
 * @param {string} tag
 * @param {(key: string) => string} t
 * @param {boolean} on
 */
async function expectTeaching(page, tag, t, on) {
  const tips = page.locator("aside.teaching-tip");
  const text = on ? await tips.textContent() : null;
  must((await tips.count()) === (on ? 1 : 0), `${tag} teaching tips ${await tips.count()}, want ${on ? 1 : 0}`);
  if (on) must(text?.includes(t("inv.count.teaching")), `${tag} teaching text ${text}`);
  log.push({ scene: `${tag} teaching`, on, tips: await tips.count() });
}

/** @param {Page} page @param {(key: string) => string} t */
async function openCounts(page, t) {
  await page.goto(`${base}/#/inventory?company=DEFAULT&view=counts`);
  await page.getByRole("table", { name: t("inv.tab.counts") }).waitFor();
}

/** @param {Page} page @param {(key: string) => string} t @param {string} id @param {string} number */
async function openCount(page, t, id, number) {
  await page.goto(`${base}/#/inventory?company=DEFAULT&view=counts&count=${id}`);
  await page.getByRole("table", { name: t("inv.count.lines") }).waitFor();
  await page.getByText(number).first().waitFor();
}

/**
 * Focus starts on the open dialog; Tab walks `want` in order and wraps to its first entry;
 * Shift+Tab from there goes back to the last. Entries are an id, an input type or button text;
 * repeated stops on one element (the date input's day, month and year) count once.
 * @param {Page} page @param {string} scene @param {string[]} want
 */
async function tabCycle(page, scene, want) {
  const focused = () =>
    page.evaluate(() => {
      const node = document.activeElement;
      return node?.id || (node instanceof HTMLInputElement ? node.type : node?.textContent?.trim()) || node?.tagName;
    });
  must(await page.evaluate(() => document.activeElement?.tagName === "DIALOG"), `${scene}: focus not on the dialog`);
  const seen = [];
  for (let step = 0; step < 20 && seen.length <= want.length; step += 1) {
    await page.keyboard.press("Tab");
    const node = await focused();
    if (seen.at(-1) !== node) seen.push(node);
  }
  await page.keyboard.press("Shift+Tab");
  seen.push(await focused());
  const expected = [...want, want[0], want.at(-1)];
  must(JSON.stringify(seen) === JSON.stringify(expected), `${scene} focus ${JSON.stringify(seen)}`);
  log.push({ scene: `${scene} focus`, seen });
}

/** @param {Page} page @param {string} name */
function button(page, name) {
  return page.getByRole("button", { name, exact: true });
}

/** @param {Page} page @param {(key: string) => string} t @param {string} product */
function counted(page, t, product) {
  return page.getByLabel(`${t("inv.count.counted")} ${product}`);
}

/**
 * Screenshots the page after checking it shows the language and theme its name claims.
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
  const want = { lang: combo.lang, theme: combo.theme, width: WIDTH };
  const wrong = Object.keys(want).filter((key) => shown[key] !== want[key]);
  must(wrong.length === 0, `${name}: page shows ${JSON.stringify(shown)}`);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
  log.push({ shot: `${name}.png`, ...shown, at: new Date().toISOString() });
  console.log(`shot ${name}.png`);
}

/** @param {unknown} ok @param {string} message */
function must(ok, message) {
  if (!ok) throw new Error(message);
}

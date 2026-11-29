// TORD-09 evidence capture (D446 exception; not product or CI code). Real Chrome, 1440 wide,
// zh/red and en/green. Acceptance 10: purchase order, sales order and quote product suggestions
// carry the stock product, and an invoice drafted from stock order PO-STOCK previews its receipt
// cost. Acceptance 6c: Tab + Enter on the saved notice's link opens invoices with no dialog; the
// sidebar link with an unsaved draft asks exactly once. Every dialog is declared per step through
// scripts/r3/dialogs.mjs (D678). Native datalist popups are browser chrome, which page
// screenshots do not show; the log records each list's options read from the page.
// Usage: node capture-tord09.mjs <address> <outDir> <yyyy-mm-dd>   (cwd = app worktree)
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { watchDialogs } from "../../../scripts/r3/dialogs.mjs";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out, day] = process.argv.slice(2);
if (!base || !out || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) {
  throw new Error("usage: capture-tord09.mjs <address> <outDir> <day>");
}
const WIDTH = 1440;
const WAIT_MS = 15_000;
const COMBOS = [
  { lang: "zh", theme: "red" },
  { lang: "en", theme: "green" },
];
const L = {
  save: { zh: "保存订单", en: "Save order" },
  toInvoices: { zh: "前往发票页", en: "Go to invoices" },
  invoicesNav: { zh: "采购与销售发票", en: "Purchase and sales invoices" },
  leaveConfirm: {
    zh: "订单草稿尚未保存。离开并放弃草稿？",
    en: "The order draft is not saved. Leave and discard it?",
  },
  product: { zh: "商品", en: "Product" },
  taxCode: { zh: "税码", en: "Tax code" },
  quantity: { zh: "数量", en: "Quantity" },
  unitPrice: { zh: "单价", en: "Unit price" },
  preview: { zh: "预览", en: "Preview" },
  previewTitle: { zh: "计算明细", en: "Calculation breakdown" },
  receiptCost: { zh: "入库成本", en: "Receipt cost" },
};
const PURCHASE_PRODUCTS = ["EXPENSE", "STOCK-A"];
const SALES_PRODUCTS = ["SERVICE", "STOCK-A"];

/** @typedef {{ lang: "zh" | "en", theme: string }} Combo */
/** @typedef {import("playwright").Page} Page */
/** @typedef {ReturnType<typeof watchDialogs>} Dialogs */
/** @typedef {{ page: Page, dialogs: Dialogs, combo: Combo, tag: string }} Scene */

const log = [];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
    await inPage(combo, tag, purchaseAndSalesOptions);
    await inPage(combo, tag, quoteOptions);
    await inPage(combo, tag, invoiceFromStockOrder);
    await inPage(combo, tag, savedNoticeLink);
    await inPage(combo, tag, dirtyDraftLeave);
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
  const context = await browser.newContext({ viewport: { width: WIDTH, height: 900 } });
  try {
    await context.addInitScript(
      (value) => window.localStorage.setItem("erp.workspace.preferences.v1", value),
      JSON.stringify({ language: combo.lang, theme: combo.theme, teaching: true }),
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

/** @param {Scene} scene */
async function purchaseAndSalesOptions({ page, combo, tag }) {
  await openOrders(page);
  await expectProducts(page, `${tag} purchase order`, PURCHASE_PRODUCTS);
  await focusStockProduct(page, combo);
  await shoot(page, combo, `01-purchase-order-options-${tag}`);
  await page.locator("#tord-side").selectOption("AR");
  await expectProducts(page, `${tag} sales order`, SALES_PRODUCTS);
  await focusStockProduct(page, combo);
  await shoot(page, combo, `02-sales-order-options-${tag}`);
}

/** @param {Scene} scene */
async function quoteOptions({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-quotes?company=DEFAULT`);
  await page.locator("#tquo-party").waitFor();
  await expectProducts(page, `${tag} quote`, SALES_PRODUCTS);
  await focusStockProduct(page, combo);
  await shoot(page, combo, `03-quote-options-${tag}`);
}

/** @param {Scene} scene */
async function invoiceFromStockOrder({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-invoices?company=DEFAULT&fromOrder=PO-STOCK`);
  await page.waitForFunction(
    () => document.querySelector("#tinv-line-0-product")?.value === "STOCK-A",
  );
  await page.locator("#tinv-externalInvoice").fill(`PO-STOCK-${tag}`);
  await page.getByRole("button", { name: L.preview[combo.lang], exact: true }).click();
  const table = page.getByRole("table", { name: L.previewTitle[combo.lang] });
  await table.getByRole("columnheader", { name: L.receiptCost[combo.lang] }).waitFor();
  const rows = await table
    .locator("tr")
    .evaluateAll((all) => all.map((row) => [...row.children].map((cell) => cell.textContent)));
  // 5 × 12.00 at fully deductible VAT (seed-trade.mjs): the receipt costs the net 60.00.
  must(rows[1]?.at(-1)?.trim() === "60.00", `${tag} receipt cost ${JSON.stringify(rows)}`);
  log.push({ scene: `${tag} invoice from PO-STOCK`, rows });
  await shoot(page, combo, `04-invoice-from-stock-order-${tag}`);
}

/**
 * Acceptance 6c, first half: the saved notice's link opens invoices without asking.
 * @param {Scene} scene
 */
async function savedNoticeLink({ page, dialogs, combo, tag }) {
  await openOrders(page);
  await fillOrder(page, combo, orderIdFor("PO-NOTICE", combo));
  await saveOrder(page, combo, tag);
  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => document.activeElement?.textContent);
  must(focused === L.toInvoices[combo.lang], `${tag} Tab from notice focused ${focused}`);
  const seen = await dialogs.step("Enter on the saved notice link", () => enterTo(page), []);
  log.push({ scene: `${tag} saved notice link`, dialogs: seen, hash: await hash(page) });
}

/**
 * Acceptance 6c, second half: leaving a dirty draft by the sidebar asks exactly once.
 * @param {Scene} scene
 */
async function dirtyDraftLeave({ page, dialogs, combo, tag }) {
  await openOrders(page);
  const draftId = orderIdFor("PO-DIRTY", combo);
  const orderIdInput = page.locator("#tord-orderId");
  await orderIdInput.fill(draftId);
  const sidebarLink = page.getByRole("link", { name: L.invoicesNav[combo.lang], exact: true });
  const seen = await dialogs.step("sidebar link with a dirty draft", () => sidebarLink.click(), [
    { type: "confirm", respond: "dismiss", message: L.leaveConfirm[combo.lang] },
  ]);
  const stayed = await hash(page);
  must(stayed.startsWith("#/trade-orders"), `${tag} dismissed leave still navigated: ${stayed}`);
  const kept = await orderIdInput.inputValue();
  must(kept === draftId, `${tag} dismissed leave lost the draft: ${kept}`);
  log.push({ scene: `${tag} dirty draft leave`, dialogs: seen, hash: stayed, draftOrderId: kept });
}

/**
 * Saves the order and waits for the focused saved notice; a rejected save fails with its alert.
 * @param {Page} page
 * @param {Combo} combo
 * @param {string} tag
 */
async function saveOrder(page, combo, tag) {
  await page.getByRole("button", { name: L.save[combo.lang], exact: true }).click();
  const notice = page.locator(".tord-saved:focus");
  const saved = await notice.waitFor().then(
    () => true,
    () => false,
  );
  const alerts = await page.getByRole("alert").evaluateAll((all) => all.map((a) => a.outerHTML));
  must(saved, `${tag} save showed no focused notice; alerts ${JSON.stringify(alerts)}`);
}

/**
 * Order codes allow only upper-case letters, digits and `_.:-`.
 * @param {string} prefix
 * @param {Combo} combo
 */
function orderIdFor(prefix, combo) {
  return `${prefix}-${combo.lang.toUpperCase()}`;
}

/** @param {Page} page */
async function openOrders(page) {
  await page.goto(`${base}/#/trade-orders?company=DEFAULT`);
  await page.locator("#tord-side").waitFor();
}

/**
 * @param {Page} page
 * @param {Combo} combo
 * @param {string} orderId
 */
async function fillOrder(page, combo, orderId) {
  await page.locator("#tord-orderId").fill(orderId);
  await page.locator("#tord-party").fill("PARTY");
  await page.locator("#tord-orderDate").fill(day);
  const values = { product: "STOCK-A", taxCode: "VAT", quantity: "2", unitPrice: "12" };
  for (const [field, value] of Object.entries(values)) {
    await lineInput(page, combo, field).fill(value);
  }
}

/**
 * @param {Page} page
 * @param {Combo} combo
 * @param {keyof typeof L} field
 */
function lineInput(page, combo, field) {
  return page.locator(`input[aria-label="${L[field][combo.lang]} L1"]`);
}

/**
 * Types the stock product into line L1 and leaves focus there, as a user picking it would.
 * @param {Page} page
 * @param {Combo} combo
 */
async function focusStockProduct(page, combo) {
  const product = lineInput(page, combo, "product");
  await product.fill("STOCK-A");
  await product.focus();
}

/**
 * @param {Page} page
 * @param {string} scene
 * @param {string[]} want
 */
async function expectProducts(page, scene, want) {
  const options = page.locator("#tord-product-options option");
  await options.first().waitFor({ state: "attached" });
  const got = await options.evaluateAll((all) => all.map((option) => option.value));
  must(sameMembers(got, want), `${scene} product suggestions ${JSON.stringify(got)}`);
  log.push({ scene: `${scene} product suggestions`, options: got });
}

/**
 * Presses Enter on the focused link and waits for the invoice page's address.
 * @param {Page} page
 */
async function enterTo(page) {
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.hash.startsWith("#/trade-invoices"));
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

/** @param {Page} page */
function hash(page) {
  return page.evaluate(() => location.hash);
}

/**
 * @param {string[]} got
 * @param {string[]} want
 */
function sameMembers(got, want) {
  return got.length === want.length && want.every((code) => got.includes(code));
}

/**
 * @param {unknown} ok
 * @param {string} message
 */
function must(ok, message) {
  if (!ok) throw new Error(message);
}

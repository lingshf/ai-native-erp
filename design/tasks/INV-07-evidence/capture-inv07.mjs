// INV-07 evidence capture (D446 exception; not product or CI code).
// Proves on real Chrome: receipt cost per stock line with "—" on other lines and the posted receipt list (AP);
// FIFO issue cost and a negative margin (AR); INSUFFICIENT_STOCK and INVENTORY_DATE_ORDER messages with the
// keyboard path Tab → "Go to field" → Enter landing on the field; the adjustments page cancel rejection with
// links to later invoices, opened by keyboard. zh/red and en/green, 1440 and 390 wide.
// D670: opening the later-invoice link (shot 08) runs last, after shots 01–07 for every combination, and every
// wait is bounded so a stuck dialog or navigation fails the run instead of hanging it.
// Usage: node capture-inv07.mjs <address> <outDir> <yyyy-mm-dd>   (cwd = app worktree, for playwright)
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out, day] = process.argv.slice(2);
if (!base || !out || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) throw new Error("usage: capture-inv07.mjs <address> <outDir> <day>");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const log = [];
const checks = [];
function check(label, ok, detail) {
  checks.push({ check: label, ok: Boolean(ok), detail });
  if (!ok) console.log(`CHECK-FAILED(recorded): ${label} ${JSON.stringify(detail)}`);
}
function must(ok, message) {
  if (!ok) throw new Error(message);
}
const L = {
  title: { zh: "采购与销售发票", en: "Purchase and sales invoices" },
  addLine: { zh: "新增行", en: "Add line" },
  preview: { zh: "预览", en: "Preview" },
  confirm: { zh: "确认过账", en: "Post invoice" },
  posted: { zh: "发票已过账。凭证：", en: "Invoice posted. Journal:" },
  previewTitle: { zh: "计算明细", en: "Calculation breakdown" },
  receiptCost: { zh: "入库成本", en: "Receipt cost" },
  issueCost: { zh: "出库成本（FIFO）", en: "Issue cost (FIFO)" },
  margin: { zh: "毛利", en: "Margin" },
  locate: { zh: "转到字段", en: "Go to field" },
  insufficient: { zh: "库存不足，无法按此数量出库。", en: "Not enough stock to issue this quantity." },
  dateOrder: { zh: "库存日期不能倒退", en: null },
  cancelOrder: { zh: "之后还有涉及相同商品的发票", en: null },
  laterInvoices: { zh: "之后的发票", en: "Later invoices" },
};
const langs = [
  ["zh", "red"],
  ["en", "green"],
];
const widths = [1440, 390];
const monthStart = `${day.slice(0, 7)}-01`;
const WAIT_MS = 15_000;
const expected = (e) =>
  /HTTP 400 POST \/api\/v1\/trade\/(invoices|actions)\/preview/u.test(e) || /status of 400/u.test(e);

async function contextFor(lang, theme, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await context.addInitScript(
    (value) => window.localStorage.setItem("erp.workspace.preferences.v1", value),
    JSON.stringify({ language: lang, theme, teaching: true }),
  );
  return context;
}
async function newPage(context, errors) {
  const page = await context.newPage();
  page.setDefaultTimeout(WAIT_MS);
  page.setDefaultNavigationTimeout(WAIT_MS);
  page.on("pageerror", (e) => errors.push(`pageerror ${e}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${m.text()} @ ${page.url()}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`));
  page.on("dialog", (d) => d.dismiss());
  return page;
}
async function state(page) {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    lang: document.documentElement.lang,
    theme: document.querySelector(".workspace")?.dataset.theme,
    width: window.innerWidth,
    hash: location.hash,
    heading: document.querySelector(".page-header h2")?.textContent?.trim(),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
}
async function shoot(page, name, want) {
  const got = await state(page);
  const bad = ["lang", "theme", "width"].filter((k) => got[k] !== want[k]);
  must(bad.length === 0, `${name}: screenshot state does not match its name ${JSON.stringify({ want, got })}`);
  check(`${name} no horizontal overflow`, got.scrollWidth <= got.innerWidth, got);
  const file = `${name}.png`;
  await page.screenshot({ path: join(out, file), fullPage: true });
  log.push({ shot: file, ...got, at: new Date().toISOString() });
  console.log(`shot ${file} scrollWidth=${got.scrollWidth} innerWidth=${got.innerWidth}`);
}
const focused = (page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return { id: active?.id ?? "", text: active?.textContent?.trim() ?? "", tag: active?.tagName, href: active?.getAttribute("href") };
  });
/** Presses Tab until `match` accepts the focused element; proves the target is keyboard reachable. */
async function tabTo(page, match, what) {
  for (let i = 0; i < 300; i++) {
    if (match(await focused(page))) return i;
    await page.keyboard.press("Tab");
  }
  throw new Error(`keyboard: ${what} not reachable by Tab`);
}

async function fillInvoice(page, lang, { side, external, date = day, lines }) {
  await page.locator("#tinv-side").selectOption(side);
  await page.locator("#tinv-party").fill("PARTY");
  await page.locator("#tinv-externalInvoice").fill(external);
  for (const field of ["accountingDate", "documentDate", "taxDate"]) await page.locator(`#tinv-${field}`).fill(date);
  for (const [index, [product, quantity, unitPrice]] of lines.entries()) {
    if (index > 0) await page.getByRole("button", { name: new RegExp(`^${L.addLine[lang]}`) }).click();
    await page.locator(`#tinv-line-${index}-product`).fill(product);
    await page.locator(`#tinv-line-${index}-taxCode`).fill("VAT");
    await page.locator(`#tinv-line-${index}-quantity`).fill(quantity);
    await page.locator(`#tinv-line-${index}-unitPrice`).fill(unitPrice);
  }
}
const previewButton = (page, lang) => page.getByRole("button", { name: L.preview[lang], exact: true });
async function previewCells(page, lang, header) {
  const table = page.getByRole("table", { name: L.previewTitle[lang] });
  await table.getByRole("columnheader", { name: header }).waitFor();
  return table.locator("tr").evaluateAll((rows) => rows.map((row) => [...row.children].map((cell) => cell.textContent?.trim())));
}
async function openInvoices(page, want) {
  await page.goto(`${base}/#/trade-invoices?company=DEFAULT`);
  await page.locator("#tinv-party").waitFor();
  const got = await state(page);
  must(got.heading === L.title[want.lang], `invoice page heading ${JSON.stringify(got)}`);
}
/** Fails after `ms` instead of waiting forever; Playwright default timeouts do not cover a stalled keypress. */
function within(ms, what, promise) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timeout ${ms}ms: ${what}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
async function rejectionAlert(page, text) {
  const alert = page.getByRole("alert").filter({ hasText: text });
  await alert.first().waitFor();
  return alert.first();
}

async function cancelRejection(page, lang) {
  await page.goto(`${base}/#/trade-adjustments?company=DEFAULT`);
  await page.locator("#tadj-kind").selectOption("cancel");
  const source = page.locator("#tadj-sourceId option", { hasText: "AP-STOCK" });
  await source.waitFor({ state: "attached" });
  await page.locator("#tadj-sourceId").selectOption(await source.getAttribute("value"));
  if (await page.locator("#tadj-reason").count()) await page.locator("#tadj-reason").fill("Fictional cancellation");
  await previewButton(page, lang).click();
  const later = await rejectionAlert(page, L.laterInvoices[lang]);
  const text = await later.textContent();
  if (L.cancelOrder[lang]) must(text.includes(L.cancelOrder[lang]), `cancel order text ${text}`);
  const hrefs = await later.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  must(hrefs.length >= 1 && hrefs.every((h) => h.startsWith("#/trade-invoices?company=DEFAULT&invoice=")), `later links ${JSON.stringify(hrefs)}`);
  return { text, hrefs };
}
/** Opens a later-invoice link by keyboard, accepting the unsaved-draft leave guard. */
async function openLaterLink(page, hrefs) {
  const tabs = await tabTo(page, (f) => f.tag === "A" && hrefs.includes(f.href), "later invoice link");
  const href = (await focused(page)).href;
  // With a dialog listener present, Enter stalls until the handler runs, so register it before pressing.
  // Every dialog is recorded and accepted: leaving must ask exactly once (QA 6101937358).
  page.removeAllListeners("dialog");
  const asked = [];
  page.on("dialog", async (dialog) => {
    asked.push({ type: dialog.type(), message: dialog.message() });
    await dialog.accept();
  });
  await within(WAIT_MS, "Enter on later invoice link", page.keyboard.press("Enter"));
  const id = new URLSearchParams(href.split("?")[1]).get("invoice");
  // The list rewrites its filters into the address, so compare the `invoice` parameter, not the whole hash.
  await page.waitForFunction(
    (wanted) => location.hash.startsWith("#/trade-invoices?") && new URLSearchParams(location.hash.split("?")[1]).get("invoice") === wanted,
    id,
    { timeout: WAIT_MS },
  );
  const detail = page.getByRole("dialog");
  await detail.waitFor({ timeout: WAIT_MS });
  must(asked.length === 1 && asked[0].type === "confirm", `leave guard asked ${JSON.stringify(asked)}`);
  return { tabs, opened: href, leaveGuard: asked, hash: await page.evaluate(() => location.hash), detail: (await detail.textContent()).slice(0, 160) };
}

const errorsByTag = new Map();
for (const [lang, theme] of langs)
  for (const width of widths) {
    const tag = `${lang}-${theme}-${width}`;
    const want = { lang, theme, width };
    const errors = [];
    errorsByTag.set(tag, errors);

    // Scene 1: AP receipt cost, then post and read the receipt list.
    let context = await contextFor(lang, theme, width);
    let page = await newPage(context, errors);
    await openInvoices(page, want);
    await fillInvoice(page, lang, { side: "AP", external: `AP-CAP-${tag}`, lines: [["STOCK-A", "5", "12"], ["EXPENSE", "1", "50"]] });
    await previewButton(page, lang).click();
    const receiptRows = await previewCells(page, lang, L.receiptCost[lang]);
    must(receiptRows[0].at(-1) === L.receiptCost[lang], `receipt header ${JSON.stringify(receiptRows[0])}`);
    must(receiptRows[1].at(-1) === "60.00" && receiptRows[2].at(-1) === "—", `receipt cells ${JSON.stringify(receiptRows)}`);
    log.push({ scene: `${tag} receipt preview`, rows: receiptRows });
    await shoot(page, `01-receipt-preview-${tag}`, want);
    await page.getByRole("button", { name: L.confirm[lang], exact: true }).click();
    const status = page.getByRole("status").filter({ hasText: L.posted[lang] });
    await status.waitFor();
    const statusText = await status.textContent();
    must(statusText.includes(`L1 STOCK-A × 5 · ${L.receiptCost[lang]} 60.00`), `posted receipt list: ${statusText}`);
    log.push({ scene: `${tag} receipt posted`, status: statusText });
    await shoot(page, `02-receipt-posted-${tag}`, want);
    await context.close();

    // Scene 2–4: AR issue cost and negative margin, then the two rejections with the keyboard path.
    context = await contextFor(lang, theme, width);
    page = await newPage(context, errors);
    await openInvoices(page, want);
    await fillInvoice(page, lang, { side: "AR", external: `AR-CAP-${tag}`, lines: [["STOCK-A", "2", "8"], ["SERVICE", "1", "100"]] });
    await previewButton(page, lang).click();
    const issueRows = await previewCells(page, lang, L.margin[lang]);
    must(JSON.stringify(issueRows[1].slice(-2)) === '["20.00","-4.00"]', `issue cells ${JSON.stringify(issueRows)}`);
    must(JSON.stringify(issueRows[2].slice(-2)) === '["—","—"]', `service line ${JSON.stringify(issueRows)}`);
    const negative = await page.locator(".tinv-negative").allTextContents();
    must(negative.includes("-4.00"), `negative margin class ${JSON.stringify(negative)}`);
    log.push({ scene: `${tag} issue preview`, rows: issueRows, negative });
    await shoot(page, `03-issue-preview-${tag}`, want);

    await page.locator("#tinv-line-0-quantity").fill("999");
    await previewButton(page, lang).click();
    const short = await rejectionAlert(page, L.insufficient[lang]);
    const shortText = await short.textContent();
    must(shortText.includes("STOCK-A") && shortText.includes("999"), `insufficient text ${shortText}`);
    await shoot(page, `04-insufficient-${tag}`, want);
    const tabs = await tabTo(page, (f) => f.tag === "BUTTON" && f.text === L.locate[lang], "Go to field");
    await page.keyboard.press("Enter");
    const landed = await focused(page);
    must(landed.id === "tinv-line-0-quantity", `insufficient focus ${JSON.stringify(landed)}`);
    log.push({ scene: `${tag} insufficient`, text: shortText, tabs, focus: landed.id });
    await shoot(page, `05-insufficient-focus-${tag}`, want);

    await page.locator("#tinv-line-0-quantity").fill("2");
    for (const field of ["accountingDate", "documentDate", "taxDate"]) await page.locator(`#tinv-${field}`).fill(monthStart);
    await previewButton(page, lang).click();
    const order = await rejectionAlert(page, day);
    const orderText = await order.textContent();
    if (L.dateOrder[lang]) must(orderText.includes(L.dateOrder[lang]), `date order text ${orderText}`);
    const orderTabs = await tabTo(page, (f) => f.tag === "BUTTON" && f.text === L.locate[lang], "Go to field");
    await page.keyboard.press("Enter");
    const dateFocus = await focused(page);
    must(dateFocus.id === "tinv-accountingDate", `date order focus ${JSON.stringify(dateFocus)}`);
    log.push({ scene: `${tag} date order`, text: orderText, tabs: orderTabs, focus: dateFocus.id });
    await shoot(page, `06-date-order-focus-${tag}`, want);
    await context.close();

    // Scene 5: adjustments cancel rejected by later invoices (the link is opened in the final pass).
    context = await contextFor(lang, theme, width);
    page = await newPage(context, errors);
    const later = await cancelRejection(page, lang);
    await shoot(page, `07-cancel-order-${tag}`, want);
    log.push({ scene: `${tag} cancel order`, text: later.text, hrefs: later.hrefs });
    await context.close();
  }

// Final pass (D670): open a later invoice from the cancel rejection, after all other shots exist.
let linkFailure = null;
try {
  for (const [lang, theme] of langs)
    for (const width of widths) {
      const tag = `${lang}-${theme}-${width}`;
      const want = { lang, theme, width };
      const context = await contextFor(lang, theme, width);
      const page = await newPage(context, errorsByTag.get(tag));
      const later = await cancelRejection(page, lang);
      log.push({ scene: `${tag} cancel link`, ...(await openLaterLink(page, later.hrefs)) });
      await shoot(page, `08-cancel-link-opened-${tag}`, want);
      await context.close();
    }
} catch (error) {
  linkFailure = String(error?.stack ?? error);
  console.log(`LINK-STEP-FAILED: ${linkFailure}`);
}

for (const [tag, errors] of errorsByTag) {
  const unexpected = errors.filter((e) => !expected(e));
  check(`${tag} no unexpected console/HTTP errors`, unexpected.length === 0, unexpected);
  must(!unexpected.some((e) => e.startsWith("pageerror")), `${tag} page errors ${JSON.stringify(unexpected)}`);
  log.push({ scene: `${tag} errors`, expected: errors.filter(expected).length, unexpected });
}

await browser.close();
await writeFile(join(out, "capture-log.json"), JSON.stringify({ day, log, checks, linkFailure }, null, 2));
const failed = checks.filter((c) => !c.ok);
console.log(`capture done shots=${log.filter((e) => e.shot).length} checks=${checks.length} failed-checks=${failed.length}`);
if (linkFailure) process.exit(1);

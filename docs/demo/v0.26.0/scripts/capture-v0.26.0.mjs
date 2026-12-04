// v0.26.0 Demo capture (release docs, not product or CI code). Real Chrome, 1440 wide, zh/red and
// en/green. AI is visible: the demo AI badge in every scene. Scenes: teaching-sample generation and
// the 7-row catalogue (FAMA-09), a demo-AI explanation of a sample (FAMA-10), the stocktake
// submission wording answered "unsupported" (AI-11), the tax interpret button disabled until a
// period is picked (AI-12). Every shot waits for a named element (the page is ready), never only
// network idle; a scene whose target never appears fails the run. Language, theme, width and the
// teaching switch are read from the page preferences and asserted before each shot.
// Not covered (no seed in this script, listed in the Demo plan as deferred): stocktake candidate
// and fill, FX realized split, FX revaluation interpret, credit sale, home attention.
// Usage: node capture-v0.26.0.mjs <address> <outDir>   (cwd = app worktree)
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out] = process.argv.slice(2);
if (!base || !out) throw new Error("usage: capture-v0.26.0.mjs <address> <outDir>");
const WIDTH = 1440;
const WAIT_MS = 30_000;
const COMBOS = [
  { lang: "zh", theme: "red" },
  { lang: "en", theme: "green" },
];
const L = {
  badge: { zh: "演示 AI", en: "Demo AI" },
  send: { zh: "生成演示", en: "Run demo" },
  candidate: { zh: "候选 · 未保存", en: "Candidate · not saved" },
  generate: { zh: "一键生成教学样例公司", en: "Generate a teaching-sample company" },
  catalogue: { zh: "教材样例", en: "Textbook samples" },
  explain: { zh: "讲解这个例子", en: "Explain this example" },
  interpretSend: { zh: "生成演示解读", en: "Run demo interpretation" },
  interpret: { zh: "AI 解读", en: "AI interpret" },
  taxHint: { zh: "选择税期后可解读", en: "Pick a tax period to interpret" },
};
const SUBMIT_COUNT = "提交盘点";

const log = [];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
    await inPage(combo, tag, textbookGenerate);
    await inPage(combo, tag, textbookExplain);
    await inPage(combo, tag, countSubmitUnsupported);
    await inPage(combo, tag, taxInterpretHint);
  }
} finally {
  await browser.close();
  await writeFile(join(out, "capture-log.json"), JSON.stringify({ log }, null, 2));
}
console.log(`capture done shots=${log.filter((entry) => entry.shot).length}`);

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
      await scene({ page, combo, tag });
      must(pageErrors.length === 0, `${tag} ${scene.name}: ${JSON.stringify(pageErrors)}`);
    } catch (error) {
      await page.screenshot({ path: join(out, `FAILED-${scene.name}-${tag}.png`) }).catch(() => {});
      throw error;
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}

async function textbookGenerate({ page, combo, tag }) {
  await page.goto(`${base}/#/companies`);
  const button = page.getByRole("button", { name: L.generate[combo.lang] });
  await button.waitFor();
  await button.click();
  const table = page.getByRole("table", { name: L.catalogue[combo.lang] });
  await table.locator("tbody tr").first().waitFor();
  await page.getByRole("status").filter({ hasText: /MA-4/u }).first().waitFor();
  const rows = await table.locator("tbody tr").count();
  log.push({ step: `${tag} catalogue rows`, rows });
  must(rows === 7, `${tag} catalogue rows ${rows}, expected 7`);
  await shoot(page, combo, `01-textbook-catalogue-${tag}`);
}

async function textbookExplain({ page, combo, tag }) {
  await page.goto(`${base}/#/companies`);
  await page.getByRole("table", { name: L.catalogue[combo.lang] }).locator("tbody tr").first().waitFor();
  const explain = page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first();
  await explain.waitFor();
  await explain.click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await shoot(page, combo, `02-textbook-explain-${tag}`);
}

async function countSubmitUnsupported({ page, combo, tag }) {
  await page.goto(`${base}/#/`);
  await openBar(page, combo);
  await page.locator("dialog.ai-command label.ai-command-prompt input").fill(SUBMIT_COUNT);
  await page.getByRole("button", { name: L.send[combo.lang] }).click();
  await page.locator("dialog.ai-command section.ai-result").waitFor();
  const text = await page.locator("dialog.ai-command section.ai-result").innerText();
  must(!text.includes(L.candidate[combo.lang]), `${tag} submit-count produced a candidate: ${text}`);
  const hash = await page.evaluate(() => location.hash);
  must(!hash.startsWith("#/inventory"), `${tag} navigated: ${hash}`);
  log.push({ step: `${tag} submit-count unsupported`, text, hash });
  await shoot(page, combo, `03-count-submit-unsupported-${tag}`);
}

async function taxInterpretHint({ page, combo, tag }) {
  const post = (path, body) =>
    fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  // A tax settlement account must not be any tax code's account, so the demo ledger gets its own.
  const account = await post("/api/v1/accounts", {
    company: "DEFAULT", code: "2199", name: "税款结算（演示）", category: "LIABILITY", reportGroup: "taxLiabilities",
    normalSide: "CREDIT", purpose: "control", controlModule: "TAX", contraOf: null, manualAllowed: false, active: true, revision: 0,
  });
  must(account.ok || account.status === 409, `${tag} settlement account: HTTP ${account.status} ${await account.text()}`);
  const chart = (await (await fetch(`${base}/api/v1/accounts?company=DEFAULT&limit=500`)).json()).items;
  const payment = chart.find((a) => a.active && a.reportGroup === "cash" && a.purpose === "general");
  must(payment, `${tag} no cash account in the chart (${chart.length} accounts)`);
  const saved = await post("/api/v1/tax-settlements/settings", {
    company: "DEFAULT", settlementAccount: "2199", paymentAccount: payment.code,
  });
  must(saved.ok || saved.status === 409, `${tag} tax settings: HTTP ${saved.status} ${await saved.text()}`);
  log.push({ step: `${tag} tax settings`, status: saved.status });
  await page.goto(`${base}/#/tax-settlements`);
  const period = page.locator("#tax-period");
  await period.waitFor();
  const button = page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).first();
  await button.waitFor();
  must(await button.isEnabled(), `${tag} tax interpret button is disabled with the default period`);
  await period.fill("2026-1");
  await page.getByText(L.taxHint[combo.lang]).first().waitFor();
  must(await button.isDisabled(), `${tag} tax interpret button is enabled with a partly typed period`);
  await shoot(page, combo, `04-tax-interpret-disabled-${tag}`);
  await period.fill("2026-11");
  await page.getByText(L.taxHint[combo.lang]).first().waitFor({ state: "detached" });
  await button.click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").waitFor();
  await shoot(page, combo, `05-tax-interpret-demo-${tag}`);
}

async function openBar(page, combo) {
  await page.locator("dialog.ai-command, header, main").first().waitFor();
  await page.keyboard.press("Control+k");
  await page.locator("dialog.ai-command").waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

/** Asserts width and the stored language, theme and teaching switch, then shoots. */
async function shoot(page, combo, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const state = await page.evaluate(() => ({
    width: window.innerWidth,
    prefs: JSON.parse(window.localStorage.getItem("erp.workspace.preferences.v1") ?? "{}"),
  }));
  must(state.width === WIDTH, `${name}: width ${state.width}`);
  must(state.prefs.language === combo.lang, `${name}: language pref ${state.prefs.language}`);
  must(state.prefs.theme === combo.theme, `${name}: theme pref ${state.prefs.theme}`);
  must(state.prefs.teaching === true, `${name}: teaching pref ${state.prefs.teaching}`);
  const loading = await page.getByText(/正在加载|Loading/u).count();
  must(loading === 0, `${name}: page still shows a loading state`);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: false });
  log.push({ shot: `${name}.png`, state });
}

function must(condition, message) {
  if (!condition) throw new Error(`assertion failed: ${message}`);
}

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
  unsupported: { zh: /本版只支持/u, en: /This release supports/u },
  teachingSwitch: { zh: "显示教学说明", en: "Show teaching explanations" },
};
const HEIGHT = 900;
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
    await inPage(combo, tag, teachingOff);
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
  // Open the AI panel so the demo badge is on screen with the catalogue.
  await page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first().click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await table.scrollIntoViewIfNeeded();
  const box = await table.boundingBox();
  must(box && box.y >= 0 && box.y + box.height <= HEIGHT, `${tag} catalogue outside the viewport: ${JSON.stringify(box)}`);
  await shoot(page, combo, `01-textbook-catalogue-${tag}`, { keepScroll: true });
}

async function textbookExplain({ page, combo, tag }) {
  await page.goto(`${base}/#/companies`);
  await page.getByRole("table", { name: L.catalogue[combo.lang] }).locator("tbody tr").first().waitFor();
  const explain = page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first();
  await explain.waitFor();
  await explain.click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").waitFor();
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
  must(L.unsupported[combo.lang].test(text), `${tag} submit-count lacks the unsupported answer: ${text}`);
  must(/AI 不代办/u.test(text), `${tag} submit-count lacks the refusal reason: ${text}`);
  const hash = await page.evaluate(() => location.hash);
  must(!hash.startsWith("#/inventory"), `${tag} navigated: ${hash}`);
  log.push({ step: `${tag} submit-count unsupported`, text, hash });
  await shoot(page, combo, `03-count-submit-unsupported-${tag}`);
}

async function taxInterpretHint({ page, combo, tag }) {
  // Read-only: the runner seeded the settings; the capture only checks them.
  const cfg = await (await fetch(`${base}/api/v1/tax-settlements/settings?company=DEFAULT`)).json();
  must(cfg.settings?.settlementAccount === "2199", `${tag} runner tax seed missing: ${JSON.stringify(cfg)}`);
  await page.goto(`${base}/#/tax-settlements`);
  const period = page.locator("#tax-period");
  await period.waitFor();
  const button = page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).first();
  await button.waitFor();
  must(await button.isEnabled(), `${tag} tax interpret button is disabled with the default period`);
  await button.click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await period.fill("2026-1");
  await page.getByText(L.taxHint[combo.lang]).first().waitFor();
  must(await button.isDisabled(), `${tag} tax interpret button is enabled with a partly typed period`);
  await shoot(page, combo, `04-tax-interpret-disabled-${tag}`);
  await period.fill("2026-11");
  await page.getByText(L.taxHint[combo.lang]).first().waitFor({ state: "detached" });
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").waitFor();
  await shoot(page, combo, `05-tax-interpret-demo-${tag}`);
}

async function teachingOff({ page, combo, tag }) {
  await page.goto(`${base}/#/tax-settlements`);
  const tips = page.locator("aside.teaching-tip");
  await tips.first().waitFor();
  const before = await tips.count();
  await page.getByRole("checkbox", { name: L.teachingSwitch[combo.lang] }).uncheck();
  await tips.first().waitFor({ state: "detached" });
  const after = await tips.count();
  log.push({ step: `${tag} teaching tips`, before, after });
  must(before > 0 && after === 0, `${tag} teaching tips before ${before} after ${after}`);
  await page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).first().click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").waitFor();
  await shoot(page, combo, `06-teaching-off-${tag}`, { teaching: false });
}

async function openBar(page, combo) {
  await page.locator("dialog.ai-command, header, main").first().waitFor();
  await page.keyboard.press("Control+k");
  await page.locator("dialog.ai-command").waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

/** Asserts width, the stored language, theme and teaching switch and a demo-AI badge inside the viewport, then shoots. */
async function shoot(page, combo, name, opts = {}) {
  const teaching = opts.teaching ?? true;
  if (!opts.keepScroll) await page.evaluate(() => window.scrollTo(0, 0));
  const state = await page.evaluate(() => ({
    width: window.innerWidth,
    prefs: JSON.parse(window.localStorage.getItem("erp.workspace.preferences.v1") ?? "{}"),
  }));
  must(state.width === WIDTH, `${name}: width ${state.width}`);
  must(state.prefs.language === combo.lang, `${name}: language pref ${state.prefs.language}`);
  must(state.prefs.theme === combo.theme, `${name}: theme pref ${state.prefs.theme}`);
  must(state.prefs.teaching === teaching, `${name}: teaching pref ${state.prefs.teaching}`);
  const badgeVisible = await page.getByText(L.badge[combo.lang]).evaluateAll(
    (els, size) =>
      els.some((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" &&
          r.top >= 0 && r.left >= 0 && r.bottom <= size.h && r.right <= size.w;
      }),
    { w: WIDTH, h: HEIGHT },
  );
  must(badgeVisible, `${name}: no demo-AI badge inside the viewport`);
  const loading = await page.getByText(/正在加载|Loading/u).count();
  must(loading === 0, `${name}: page still shows a loading state`);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: false });
  log.push({ shot: `${name}.png`, state, badgeVisible });
}

function must(condition, message) {
  if (!condition) throw new Error(`assertion failed: ${message}`);
}

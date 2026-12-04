// v0.25.0 Demo capture (release docs, not product or CI code). Real Chrome, 1440 wide, zh/red and
// en/green. AI is visible: the demo AI badge in the command bar, a journal candidate filled in
// (not saved), the unsupported reply for the stocktake wording, an AI interpretation on the ledger
// reports page and the close checklist. Language, theme, width and the teaching switch are read
// from the page preferences and asserted before each shot. Dialogs are declared per step (D678).
// Usage: node capture-v0.25.0.mjs <address> <outDir>   (cwd = app worktree)
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";

const { chromium } = createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out] = process.argv.slice(2);
if (!base || !out) throw new Error("usage: capture-v0.25.0.mjs <address> <outDir>");
const WIDTH = 1440;
const WAIT_MS = 20_000;
const COMBOS = [
  { lang: "zh", theme: "red" },
  { lang: "en", theme: "green" },
];
const L = {
  badge: { zh: "演示 AI", en: "Demo AI" },
  send: { zh: "生成演示", en: "Run demo" },
  fill: { zh: "填入凭证（不保存）", en: "Fill a journal (not saved)" },
  candidate: { zh: "候选 · 未保存", en: "Candidate · not saved" },
  interpret: { zh: "AI 解读", en: "AI interpret" },
  interpretSend: { zh: "生成演示解读", en: "Run demo interpretation" },
};
const PROMPT = "服务收入";
const STOCKTAKE = "盘点";

const log = [];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
    await inPage(combo, tag, commandBarJournal);
    await inPage(combo, tag, commandBarUnsupported);
    await inPage(combo, tag, ledgerInterpret);
    await inPage(combo, tag, closeChecklist);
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
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}

async function commandBarJournal({ page, combo, tag }) {
  await page.goto(`${base}/#/`);
  await openBar(page, combo);
  await page.locator("dialog.ai-command label.ai-command-prompt input").fill(PROMPT);
  await page.getByRole("button", { name: L.send[combo.lang] }).click();
  await page.getByText(L.candidate[combo.lang]).waitFor();
  await shoot(page, combo, `01-command-bar-journal-${tag}`);
  await page.getByRole("button", { name: L.fill[combo.lang] }).click();
  await page.waitForFunction(() => location.hash.startsWith("#/journals"));
  await settle(page);
  await shoot(page, combo, `02-journal-filled-${tag}`);
}

async function commandBarUnsupported({ page, combo, tag }) {
  await page.goto(`${base}/#/`);
  await openBar(page, combo);
  await page.locator("dialog.ai-command label.ai-command-prompt input").fill(STOCKTAKE);
  await page.getByRole("button", { name: L.send[combo.lang] }).click();
  await page.locator("dialog.ai-command section.ai-result").waitFor();
  const text = await page.locator("dialog.ai-command section.ai-result").innerText();
  must(!text.includes(L.candidate[combo.lang]), `${tag} stocktake produced a candidate: ${text}`);
  const hash = await page.evaluate(() => location.hash);
  must(!hash.startsWith("#/inventory"), `${tag} navigated: ${hash}`);
  log.push({ step: `${tag} unsupported`, text, hash });
  await shoot(page, combo, `03-command-bar-unsupported-${tag}`);
}

async function ledgerInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/ledger-reports?company=DEFAULT`);
  await page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).first().click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await settle(page);
  await shoot(page, combo, `04-ledger-interpret-${tag}`);
}

async function closeChecklist({ page, combo, tag }) {
  await page.goto(`${base}/#/period-close?company=DEFAULT`);
  await settle(page);
  await shoot(page, combo, `05-period-close-${tag}`);
}

async function openBar(page, combo) {
  await settle(page);
  await page.keyboard.press("Control+k");
  await page.locator("dialog.ai-command").waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

async function settle(page) {
  await page.waitForLoadState("networkidle");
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
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: false });
  log.push({ shot: `${name}.png`, state });
}

function must(condition, message) {
  if (!condition) throw new Error(`assertion failed: ${message}`);
}

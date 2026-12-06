// PANEL-01 解读面板让位前 / 后截图：node design/ui/screenshots/PANEL-01/capture.mjs <address> <outDir> <before|after>
// <address> 是用临时 SQLite 账套、AI_PROVIDER=demo 启动的本地服务器（不得用 4173）；脚本先一键生成教学样例，
// 再截 FA-5 zh-red 1440/1024/390、en-green 1440 与 MA-8 en-green 1440，每张都打开 ✦ 面板并生成演示解读。
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const repo = process.cwd();
const { chromium } = createRequire(join(repo, "package.json"))("playwright");
const [base, out, tag] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const L = {
  zh: { open: "打开", interpret: "✦ AI 解读", send: "✦ 生成演示解读", title: "✦ AI 解读" },
  en: { open: "Open", interpret: "✦ AI interpret", send: "✦ Run demo interpretation", title: "✦ AI interpretation" },
};
const browser = await chromium.launch({ headless: true });

async function page(lang, theme, width, height = 900) {
  const context = await browser.newContext({ viewport: { width, height } });
  const p = await context.newPage();
  await p.addInitScript((pref) => localStorage.setItem("erp.workspace.preferences.v1", JSON.stringify(pref)), {
    language: lang,
    theme,
    teaching: false,
  });
  return p;
}

// The 打开 link renders before the host company loads; clicking it then lands on DEFAULT. Ledger samples wait for company=.
async function openFromList(p, lang, id, ledger) {
  await p.goto(`${base}/#/companies`);
  const href = ledger ? '[href*="company="]' : "";
  await p.locator(`a[aria-label="${L[lang].open} ${id}"]${href}`).click();
}

async function interpret(p, lang, opener) {
  await (opener ?? p.getByRole("button", { name: L[lang].interpret, exact: true })).first().click();
  const panel = p.getByRole("complementary", { name: L[lang].title, exact: true });
  await panel.getByRole("button", { name: L[lang].send, exact: true }).click();
  await panel.getByRole("article").waitFor();
  await p.waitForTimeout(300);
}

async function generate() {
  const p = await page("zh", "red", 1440);
  await p.goto(`${base}/#/companies`);
  await p.getByRole("button", { name: "一键生成教学样例公司", exact: true }).click();
  await p.getByRole("link", { name: "打开 FA-5", exact: true }).waitFor({ timeout: 30_000 });
  await p.context().close();
}

async function fa5(lang, theme, width) {
  const p = await page(lang, theme, width, width === 390 ? 844 : 900);
  await openFromList(p, lang, "FA-5", true);
  // FA-5 is TB02 / 2026-01: wait for its current ratio and ROE instead of any table.
  await p.waitForFunction(() => /34\.94[\s\S]*20\.14\s?%/u.test(document.querySelector("main")?.innerText ?? ""));
  await interpret(p, lang);
  await p.screenshot({ path: join(out, `${tag}-fa5-${lang}-${theme}-${width}.png`) });
  await p.context().close();
}

async function ma8() {
  const p = await page("en", "green", 1440);
  await openFromList(p, "en", "MA-8");
  const frame = p.locator(".process-costing-frame");
  // MA-8's weighted-average cost per unit; the comparison rows must be in the shot next to the open panel.
  await frame.locator("td.num", { hasText: "49.00" }).first().waitFor();
  await interpret(p, "en", p.getByRole("button", { name: "✦ Ask AI to interpret this comparison", exact: true }));
  await frame.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(out, `${tag}-ma8-en-green-1440.png`) });
  await p.context().close();
}

try {
  await generate();
  await fa5("zh", "red", 1440);
  await fa5("en", "green", 1440);
  await ma8();
  await fa5("zh", "red", 1024);
  await fa5("zh", "red", 390);
} finally {
  await browser.close();
}



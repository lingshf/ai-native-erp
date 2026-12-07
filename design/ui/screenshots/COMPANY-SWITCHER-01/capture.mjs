// COMPANY-SWITCHER-01 (D966) 应用栏 unlisted 状态截图：node design/ui/screenshots/COMPANY-SWITCHER-01/capture.mjs <webDist> <outDir>
// 只用虚构夹具：静态托管 <webDist>，/api/v1/companies 第一页 100 家虚构公司并带 nextCursor，第二页才有 TB02；
// 其它 /api 一律 404。地址为 /#/management/cvp?company=TB02，应用栏占位与页内提示都应是 unlisted 文案。
// 系统 Chrome（channel=chrome），DPR = 1，视口 1440×900，中文红、英文绿各一张。每张断言应用栏占位即 unlisted 文案、
// 页内有同一句提示，且全页不出现“找不到 / not found”。
import { createReadStream, existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const [webRoot, outDir] = process.argv.slice(2, 4).map((p) => p && resolve(p));
if (!webRoot || !outDir) throw new Error("usage: capture.mjs <webDist> <outDir>");

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  const file = join(webRoot, path === "/" ? "index.html" : path);
  if (!file.startsWith(webRoot) || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const origin = `http://127.0.0.1:${server.address().port}`;

const company = (code) => ({
  code,
  name: `Company ${code}`,
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
});
const firstPage = [
  ...Array.from({ length: 99 }, (_, n) => company(`C${String(n).padStart(3, "0")}`)),
  company("TB01"),
];
const sentence = { zh: "公司 TB02 不在已加载的页中", en: "Company TB02 is not on the loaded pages" };

/** Fictional API: two company pages, TB02 only on the second; every other read is 404. */
function answer(route) {
  const url = new URL(route.request().url());
  if (url.pathname !== "/api/v1/companies")
    return route.fulfill({ status: 404, json: { error: { code: "NOT_FOUND" } } });
  const next = url.searchParams.get("cursor");
  const page = next ? { items: [company("TB02")], nextCursor: null } : { items: firstPage, nextCursor: "TB01" };
  return route.fulfill({ json: page });
}

const browser = await chromium.launch({ channel: "chrome" });
await mkdir(outDir, { recursive: true });
let failed = 0;
try {
  for (const [language, theme] of [
    ["zh", "red"],
    ["en", "green"],
  ]) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    await context.addInitScript((value) => {
      window.localStorage.setItem("erp.workspace.preferences.v1", value);
    }, JSON.stringify({ language, theme, teaching: false }));
    await context.route(`${origin}/api/**`, answer);
    const tab = await context.newPage();
    await tab.goto(`${origin}/#/management/cvp?company=TB02`);
    await tab.locator("main [role=status]").filter({ hasText: sentence[language] }).waitFor();
    await tab.evaluate(() => document.fonts.ready);
    const shown = await tab.evaluate(
      () => document.getElementById("workspace-company")?.selectedOptions[0]?.textContent,
    );
    const body = await tab.evaluate(() => document.body.textContent ?? "");
    const ok = shown === sentence[language] && !/找不到|not found/iu.test(body);
    if (!ok) failed++;
    const file = `app-bar-unlisted-${language}-${theme}-1440.png`;
    await tab.screenshot({ path: join(outDir, file) });
    console.log(`${ok ? "PASS" : "FAIL"} ${file} app bar: ${shown}`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (failed) {
  console.error(`${failed} screenshot(s) failed the checks`);
  process.exitCode = 1;
}

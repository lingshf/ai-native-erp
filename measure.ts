// Temporary S73 ④b measurement (not committed): E and I in real Chrome on a temp ledger.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { build } from "vite";
import { MasterDataService } from "@erp/core/application";
import { fa26Contrasts } from "@erp/core/textbook";
import { createSqliteStorage } from "../packages/infra/src/storage/index.ts";
import { createMasterDataStore } from "../packages/infra/src/storage/master-data.ts";
import { SqliteExecutor } from "../packages/infra/src/workers/executor.ts";
import { createApi } from "../packages/infra/src/http/index.ts";
import { composeAiAssistant, executorAiReads } from "../packages/infra/src/ai-composition.ts";
import { governmentGrantEn } from "../packages/web/src/government-grant/government-grant-labels-en.ts";
import { governmentGrantZh } from "../packages/web/src/government-grant/government-grant-labels.ts";
import { investmentCenterEn } from "../packages/web/src/management/investment-center-labels-en.ts";
import { investmentCenterZh } from "../packages/web/src/management/investment-center-labels.ts";

const label = process.argv[2] ?? "run";
const here = import.meta.dirname;
const root = join(here, "..");
const dir = await mkdtemp(join(tmpdir(), "erp-4b-"));
const webRoot = join(dir, "web");
await build({
  root: join(root, "packages/web"),
  configFile: join(root, "packages/web/vite.config.ts"),
  logLevel: "error",
  build: { outDir: webRoot, emptyOutDir: true },
});
const filename = join(dir, "m.sqlite");
const storage = createSqliteStorage({ filename });
await storage.migrate();
await storage.close();
const store = createMasterDataStore({ filename });
await new MasterDataService(store).initialize(2026);
await store.close();
const executor = await SqliteExecutor.create({ filename });
const services = executor.services();
const ai = await composeAiAssistant({ provider: "demo" }, executorAiReads(services));
const api = await createApi({
  ...services,
  ...ai,
  webRoot,
  allowPortZero: true,
  environment: { ERP_PROFILE: "local", ERP_HOST: "127.0.0.1", ERP_PORT: "0" },
});
const address = await api.listen();
const results: Record<string, unknown> = {};
const shotDir = join(here, `shots-${label}`);
await mkdir(shotDir, { recursive: true });
const gg = { zh: governmentGrantZh, en: governmentGrantEn };
const ic = { zh: investmentCenterZh, en: investmentCenterEn };
type Lang = "zh" | "en";

async function newPage(browser: Browser, language: Lang, theme: string, width: number, height: number) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript(
    (p) => localStorage.setItem("erp.workspace.preferences.v1", JSON.stringify(p)),
    { language, theme, teaching: true },
  );
  return page;
}

const ggTable = (page: Page) =>
  page.evaluate(() => {
    const table = document.querySelector<HTMLElement>(".gg-table");
    if (!table) return null;
    const frame = table.closest<HTMLElement>(".grid-wrap") as HTMLElement;
    const end = frame.getBoundingClientRect().left + frame.clientLeft + frame.clientWidth;
    const heads = [...table.querySelectorAll<HTMLElement>("thead th")].map((th) => {
      const box = th.getBoundingClientRect();
      return {
        text: th.textContent,
        width: Math.round(box.width),
        height: Math.round(box.height),
        scroll: th.scrollWidth,
        client: th.clientWidth,
        visible: box.right <= end + 0.5,
      };
    });
    const cut = [...table.querySelectorAll(".num")].filter(
      (cell) => cell.getBoundingClientRect().right > end + 0.5,
    ).length;
    const main = document.querySelector("main") as HTMLElement;
    return {
      frame: { scroll: frame.scrollWidth, client: frame.clientWidth },
      main: { scroll: main.scrollWidth, client: main.clientWidth },
      page: { scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth },
      columnsVisible: heads.filter((h) => h.visible).length,
      numCellsCut: cut,
      heads,
    };
  });

async function openGgPanel(page: Page, language: Lang) {
  await page.getByRole("button", { name: gg[language]["gg.explain"] }).first().click();
  await page.getByRole("complementary").first().waitFor();
  await page.waitForTimeout(400);
}

async function fillWidest(page: Page) {
  const input = fa26Contrasts.widest.inputs;
  for (const field of ["cost", "residual", "life", "grant"] as const)
    await page.locator(`#gg-${field}`).fill(input[field]);
  await page.waitForTimeout(300);
}

async function loadGg(page: Page, language: Lang) {
  await page.goto(`${address}/#/government-grants?company=TB01`);
  await page.getByRole("button", { name: gg[language]["gg.sample"], exact: true }).click();
  await page.locator(".gg-table tbody tr").first().waitFor();
  await page.waitForTimeout(300);
}

async function measureGg(browser: Browser, language: Lang, theme: string) {
  const key = `E ${language}-${theme}`;
  const page = await newPage(browser, language, theme, 1440, 900);
  await loadGg(page, language);
  results[`${key} 1440 closed`] = await ggTable(page);
  await page.locator(".gg-results").screenshot({ path: join(shotDir, `gg-${language}-${theme}-1440-closed.png`) });
  await openGgPanel(page, language);
  results[`${key} 1440 open`] = await ggTable(page);
  await page.screenshot({ path: join(shotDir, `gg-${language}-${theme}-1440-open.png`) });
  if (theme === "red") {
    await fillWidest(page);
    results[`${key} 1440 open widest`] = await ggTable(page);
    await page.screenshot({ path: join(shotDir, `gg-${language}-1440-open-widest.png`) });
  }
  await page.close();
  const narrow = await newPage(browser, language, theme, 390, 844);
  await loadGg(narrow, language);
  results[`${key} 390`] = await ggTable(narrow);
  await narrow.locator(".gg-results").screenshot({ path: join(shotDir, `gg-${language}-${theme}-390.png`) });
  await narrow.close();
}

const icLayout = (page: Page) =>
  page.evaluate(() => {
    const box = (e: Element | null) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height) };
    };
    const describe = (e: Element) => `${e.tagName.toLowerCase()}.${[...e.classList].join(".")}`;
    const fields = [...document.querySelectorAll(".investment-field")].map((e) =>
      Math.round(e.getBoundingClientRect().width),
    );
    const blocks = [...document.querySelectorAll(".investment-block")].map((e) => ({
      ...box(e),
      columns: getComputedStyle(e).gridTemplateColumns, width: Math.round(e.getBoundingClientRect().width),
    }));
    const style = getComputedStyle(document.documentElement);
    return {
      scrollY: Math.round(scrollY),
      innerHeight,
      appBar: Number.parseFloat(style.getPropertyValue("--appbar-h")),
      sections: [...document.querySelectorAll(".page.investment > *")].map((e) => ({
        el: describe(e),
        ...box(e),
      })),
      inputs: box(document.querySelector(".investment-inputs")),
      blocks,
      minField: Math.min(...fields),
      fields,
      opener: box(document.activeElement),
      firstRow: box(document.querySelector(".investment-table tbody tr")),
      page: { scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth },
    };
  });

async function tabToOpener(page: Page, language: Lang) {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    scrollTo(0, 0);
  });
  const name = ic[language]["center.explain"];
  for (let i = 0; i < 80; i++) {
    const on = await page.evaluate((n) => document.activeElement?.tagName === "BUTTON" && (document.activeElement.textContent?.includes(n) ?? false), name);
    if (on) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Tab never reached ✦");
}

async function measureIc(browser: Browser, language: Lang, theme: string) {
  const key = `I ${language}-${theme}`;
  for (const [width, height] of [[1440, 900], [1440, 1000], [1180, 768], [390, 844]] as const) {
    const page = await newPage(browser, language, theme, width, height);
    await page.goto(`${address}/#/management/investment-center?company=TB01`);
    await page.getByRole("button", { name: ic[language]["center.sample"], exact: true }).click();
    await page.locator(".investment-table tbody tr").first().waitFor();
    await page.waitForTimeout(300);
    await tabToOpener(page, language);
    await page.waitForTimeout(200);
    results[`${key} ${width}x${height}`] = await icLayout(page);
    await page.screenshot({ path: join(shotDir, `ic-${language}-${theme}-${width}x${height}.png`) });
    await page.close();
  }
}

const browser = await chromium.launch({ channel: "chrome", headless: false });
try {
  const first = await newPage(browser, "zh", "red", 1440, 900);
  await first.goto(`${address}/#/companies`);
  await first.getByRole("button", { name: "一键生成教学样例公司" }).click();
  await first.getByRole("status").getByText(/TB03/u).waitFor();
  await first.close();
  for (const [language, theme] of [["zh", "red"], ["en", "green"], ["zh", "green"], ["en", "red"]] as const) {
    if (process.argv[3] !== "ic") await measureGg(browser, language, theme);
    await measureIc(browser, language, theme);
  }
} finally {
  await browser.close();
}
const out = join(here, `measure-${label}.json`);
await writeFile(out, JSON.stringify({ label, results }, null, 1));
await api.close();
await executor.close();
await rm(dir, { recursive: true, force: true });
console.log(`wrote ${out}`);

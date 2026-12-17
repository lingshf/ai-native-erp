// Temporary S73 ④a measurement (not committed): A, B, C in real Chrome on a temp ledger.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { build } from "vite";
import { MasterDataService } from "@erp/core/application";
import { createSqliteStorage } from "../packages/infra/src/storage/index.ts";
import { createMasterDataStore } from "../packages/infra/src/storage/master-data.ts";
import { SqliteExecutor } from "../packages/infra/src/workers/executor.ts";
import { createApi } from "../packages/infra/src/http/index.ts";
import { composeAiAssistant, executorAiReads } from "../packages/infra/src/ai-composition.ts";

const label = process.argv[2] ?? "run";
const shots = process.argv[3] === "shots";
const here = import.meta.dirname;
const root = join(here, "..");
const dir = await mkdtemp(join(tmpdir(), "erp-4a-"));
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
if (shots) await mkdir(shotDir, { recursive: true });

const prefs = (page: Page, language: string, theme: string, teaching: boolean) =>
  page.addInitScript(
    (p) => localStorage.setItem("erp.workspace.preferences.v1", JSON.stringify(p)),
    { language, theme, teaching },
  );

const mainTable = (page: Page) =>
  page.evaluate(() => {
    const frame = document.querySelector<HTMLElement>("section.companies > .grid-wrap");
    if (!frame) return null;
    const r1 = (n: number) => Math.round(n * 10) / 10;
    const lastRights = [...frame.querySelectorAll<HTMLElement>("tbody td:last-child > *")].map(
      (e) => r1(e.getBoundingClientRect().right),
    );
    const names = [...frame.querySelectorAll<HTMLElement>("tbody td:nth-child(2)")].map((e) => ({
      text: e.textContent,
      height: Math.round(e.getBoundingClientRect().height),
      ws: getComputedStyle(e).whiteSpace,
    }));
    return {
      scroll: frame.scrollWidth,
      client: frame.clientWidth,
      frameRight: r1(frame.getBoundingClientRect().right),
      lastRights,
      th: [...frame.querySelectorAll("thead th")].map((e) =>
        Math.round(e.getBoundingClientRect().width),
      ),
      names,
      page: { scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth },
    };
  });

const sampleTable = (page: Page) =>
  page.evaluate(() => {
    const table = document.querySelector<HTMLElement>(".textbook-table");
    if (!table) return null;
    const frame = table.closest<HTMLElement>(".grid-wrap")!;
    const lineCount = (e: Element) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    };
    const worst = (sel: string) => Math.max(0, ...[...table.querySelectorAll(sel)].map(lineCount));
    return {
      width: Math.round(table.getBoundingClientRect().width),
      frame: { scroll: frame.scrollWidth, client: frame.clientWidth },
      th: [...table.querySelectorAll("thead th")].map((e) =>
        Math.round(e.getBoundingClientRect().width),
      ),
      badgeLines: worst(".badge"),
      starLines: worst("td:last-child > .btn"),
    };
  });

const appbarOverflow = (page: Page) =>
  page.evaluate(() => {
    const client = document.documentElement.clientWidth;
    const describe = (e: Element) => {
      const id = e.id ? `#${e.id}` : "";
      const cls = typeof e.className === "string" && e.className ? `.${e.className.trim().split(/\s+/).join(".")}` : "";
      return `${e.tagName.toLowerCase()}${id}${cls}`;
    };
    const over = [...document.querySelectorAll(".appbar, .appbar *")]
      .map((e) => ({ el: describe(e), ...e.getBoundingClientRect().toJSON() }))
      .filter((e) => e.right > client + 0.5)
      .map(({ el, left, right, width }) => ({ el, left, right, width }));
    const pageOver = [...document.querySelectorAll("body *")]
      .filter((e) => e.getBoundingClientRect().right > client + 0.5)
      .slice(0, 12)
      .map(describe);
    const boxes = (sel: string) =>
      [...document.querySelectorAll(sel)].map((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return `${describe(e)} L${r.left.toFixed(1)} W${r.width.toFixed(1)} minW=${s.minWidth}`;
      });
    return {
      scroll: document.documentElement.scrollWidth,
      client,
      over,
      pageOver,
      appbar: boxes(".appbar > *"),
      prefs: boxes(".appbar-prefs > *, .appbar-pref > *, .appbar-company *"),
    };
  });

async function openPanel(page: Page) {
  await page.locator(".textbook-table td:last-child > .btn:not([disabled])").first().click();
  await page.getByRole("complementary").first().waitFor();
  await page.waitForTimeout(400);
}

async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: join(shotDir, `${name}.png`) });
}

for (const mode of ["classic", "overlay"] as const) {
  const browser = await chromium.launch({ channel: "chrome", headless: mode === "overlay" });
  try {
    if (mode === "classic") {
      const first = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await prefs(first, "zh", "red", false);
      await first.goto(`${address}/#/companies`);
      await first.getByRole("button", { name: "一键生成教学样例公司" }).click();
      await first.getByRole("status").getByText(/TB03/u).waitFor();
      await first.close();
    }
    for (const [language, theme] of [
      ["zh", "red"],
      ["en", "green"],
      ["zh", "green"],
      ["en", "red"],
    ]) {
      const key = `${mode}/${language}-${theme}`;
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await prefs(page, language, theme, false);
      await page.goto(`${address}/#/companies?company=TB01`);
      await page.locator(".textbook-table").waitFor();
      await page.waitForTimeout(400);
      results[`A ${key} 1440 closed`] = await mainTable(page);
      results[`C ${key} 1440 closed`] = await sampleTable(page);
      await shot(page, `${mode}-${language}-${theme}-1440-closed`);
      if (theme === "red" || theme === "green") {
        await page.setViewportSize({ width: 1180, height: 900 });
        results[`A ${key} 1180 closed`] = await mainTable(page);
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(200);
        results[`A ${key} 390`] = await mainTable(page);
        await page.setViewportSize({ width: 1440, height: 900 });
        await openPanel(page);
        results[`A ${key} 1440 open`] = await mainTable(page);
        results[`C ${key} 1440 open`] = await sampleTable(page);
        await shot(page, `${mode}-${language}-${theme}-1440-open`);
      }
      await page.close();
      for (const teaching of [false, true]) {
        const narrow = await browser.newPage({ viewport: { width: 390, height: 844 } });
        await prefs(narrow, language, theme, teaching);
        await narrow.goto(`${address}/#/companies?company=TB01`);
        await narrow.locator(".textbook-table").waitFor();
        await narrow.waitForTimeout(300);
        results[`B ${key} 390 teaching=${teaching}`] = await appbarOverflow(narrow);
        await shot(narrow, `${mode}-${language}-${theme}-390-teaching-${teaching}`);
        if (!teaching)
          for (const width of [768, 1180]) {
            await narrow.setViewportSize({ width, height: 844 });
            await narrow.waitForTimeout(200);
            results[`B ${key} ${width}`] = await appbarOverflow(narrow);
            if (shots)
              await narrow.locator(".appbar").screenshot({
                path: join(shotDir, `${mode}-${language}-${theme}-appbar-${width}.png`),
              });
          }
        await narrow.close();
      }
    }
  } finally {
    await browser.close();
  }
}
const out = join(here, `measure-${label}.json`);
await writeFile(out, JSON.stringify({ label, results }, null, 1));
await api.close();
await executor.close();
await rm(dir, { recursive: true, force: true });
console.log(`wrote ${out}`);

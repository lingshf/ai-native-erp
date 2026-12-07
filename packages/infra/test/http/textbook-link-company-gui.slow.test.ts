// TBLINK-01 (D960) in real Chrome over a real server. While Generate refetches the company list
// and the catalogue (both held here), "打开 FA-1" is a disabled button: a forced mouse click and
// every Tab stop lead nowhere, and once the reads finish the link opens FA-1 in TB01. An unknown
// ?company= names the code and its button focuses the company select; a failed catalogue or
// company-list read offers a retry reached and pressed with the keyboard.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test } from "vitest";
import type { Page, Route } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { companyZh } from "../../../web/src/ui/company-labels.ts";
import { masterZh } from "../../../web/src/ui/master-labels.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import { activate, isFocused } from "../support/textbook-walkthrough-keys.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("textbook-link", name, started);
const log = diagnostics("textbook-link");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const OPEN_FA1 = `${companyZh["co.open"]} FA-1`;
const OPEN_MA1 = `${companyZh["co.open"]} MA-1`;
const TAB_STOPS = 40;
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "textbook-link.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  address = await (await serveFile(harness.webRoot, servers, filename, "TB08")).listen();
  phase("database", started);
}, 60_000);
afterAll(() => closeAll(undefined, servers));

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;

const isListRead = (url: string) =>
  /\/api\/v1\/companies\?/u.test(url) || url.endsWith("/api/v1/demo/textbook");

/** Holds every GET of the company list and the catalogue until `release()`. */
async function holdListReads(page: Page) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => isListRead(url.href),
    async (route: Route) => {
      if (route.request().method() === "GET") await gate;
      await route.fallback();
    },
  );
  return () => release();
}

/** The accessible names of every Tab stop after the focused element. */
async function tabStopNames(page: Page) {
  const names: string[] = [];
  for (let stop = 0; stop < TAB_STOPS; stop++) {
    await page.keyboard.press("Tab");
    names.push(
      await page.evaluate(() => {
        const element = document.activeElement;
        return element?.getAttribute("aria-label") ?? element?.textContent?.trim() ?? "";
      }),
    );
  }
  return names;
}

test("AC3: Open FA-1 clicked or tabbed to while the lists reload goes nowhere, then opens TB01", async () => {
  await runCase(zhRed("textbook-link-fast"), async (page) => {
    await page.goto(`${address}/#/companies`);
    const generate = button(page, companyZh["tb.generate"]);
    await visible(generate);
    const release = await holdListReads(page);
    await generate.focus();
    await page.keyboard.press("Enter");
    const open = page.getByLabel(OPEN_FA1, { exact: true });
    await visible(page.getByRole("status").getByText(companyZh["tb.loadingCompany"]));
    await open.click({ force: true });
    assert.equal(await open.evaluate((element) => element.tagName), "BUTTON");
    assert.ok(await open.isDisabled());
    assert.ok(!(await tabStopNames(page)).includes(OPEN_FA1));
    assert.match(page.url(), /#\/companies$/u);
    release();
    const link = page.getByRole("link", { name: OPEN_FA1, exact: true });
    await visible(link);
    assert.equal(await link.getAttribute("href"), "#/journals?company=TB01");
    await link.click();
    await page.waitForURL(/#\/journals\?company=TB01$/u);
  });
}, 60_000);

test("AC7: an unknown ?company= names ZZ; its button focuses the select, which picks the host", async () => {
  await runCase(zhRed("textbook-link-missing"), async (page) => {
    await page.goto(`${address}/#/companies?company=ZZ`);
    const alert = page.getByRole("alert");
    await visible(alert.getByText(companyZh["tb.missingCompany"].replace("{code}", "ZZ")));
    assert.equal(await page.getByText(companyZh["tb.loadingCompany"]).count(), 0);
    assert.equal(await page.getByRole("link", { name: OPEN_MA1, exact: true }).count(), 0);
    await activate(page, button(alert, companyZh["tb.chooseCompany"]));
    const select = page.locator("#workspace-company");
    assert.ok(await isFocused(select));
    await select.selectOption("TB02");
    const link = page.getByRole("link", { name: OPEN_MA1, exact: true });
    await visible(link);
    assert.equal(await link.getAttribute("href"), "#/management/cvp?company=TB02&sample=MA-1");
  });
}, 60_000);

test("AC5: a failed catalogue read offers Retry by keyboard, which reads it once and links", async () => {
  await runCase(zhRed("textbook-link-retry"), async (page) => {
    let reads = 0;
    await page.route(
      (url) => url.href.endsWith("/api/v1/demo/textbook"),
      async (route: Route) => {
        if (route.request().method() !== "GET") return route.fallback();
        reads += 1;
        if (reads === 1) return route.fulfill({ status: 500, body: "{}" });
        return route.fallback();
      },
    );
    await page.goto(`${address}/#/companies?company=TB01`);
    const alert = page.getByRole("alert");
    await visible(alert.getByText(masterZh["master.error"]));
    assert.equal(await page.getByRole("link", { name: OPEN_FA1, exact: true }).count(), 0);
    await activate(page, button(alert, masterZh["master.retry"]));
    const link = page.getByRole("link", { name: OPEN_FA1, exact: true });
    await visible(link);
    assert.equal(await link.getAttribute("href"), "#/journals?company=TB01");
    assert.equal(reads, 2);
  });
}, 60_000);

test("AC8: a company list answered 500 offers Retry by keyboard, which reads it again and links", async () => {
  await runCase(zhRed("textbook-link-list-retry"), async (page) => {
    let reads = 0;
    await page.route(
      (url) => /\/api\/v1\/companies\?/u.test(url.href),
      async (route: Route) => {
        reads += 1;
        if (reads === 1) return route.fulfill({ status: 500, body: "{}" });
        return route.fallback();
      },
    );
    await page.goto(`${address}/#/companies?company=TB01`);
    const retry = button(page.getByRole("alert"), masterZh["master.retry"]);
    await visible(retry);
    assert.equal(await page.getByRole("link", { name: OPEN_FA1, exact: true }).count(), 0);
    await activate(page, retry);
    const link = page.getByRole("link", { name: OPEN_FA1, exact: true });
    await visible(link);
    assert.equal(await link.getAttribute("href"), "#/journals?company=TB01");
    assert.equal(reads, 2);
  });
}, 60_000);

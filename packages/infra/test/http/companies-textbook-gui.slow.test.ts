// FAMA-02b AC2–AC3 (D842, D848): the companies page in real Chrome over a real demo-AI server.
// A sandbox company created in the form opens with the resident banner, which follows it to other
// pages; a repeated code shows the server's conflict. One click generates TB01–TB03 (FAMA-09,
// D880), whose FA-1 row has "✦ 讲解这个例子": the scripted answer comes back for exactly the
// scenario scope. FAMA-09: the list has all nine samples (MA-5 added by FAMA-12, MA-6 by FAMA-13), FA-2's explanation quotes its figures,
// MA-1 and MA-2 open prefilled and calculated, and none of it writes (all-table hash and
// PRAGMA data_version, D859; the generation is the positive control). Posting fails for TB08
// after it was created (D856 ⑪): the page names TB08, which stays in the list. UI-21 (D1267):
// beside the open panel at 1440 px the ✦ column shows without a sideways scroll, in zh-red and
// en-green; at 390 px the table scrolls inside its frame, with the fade hint. S73 ④a (a1): with the
// textbook companies listed, the main company table's last column shows unscrolled at 1440 px with
// the panel closed, in zh-red and en-green (overlay scrollbars here; classic ones measured in the PR).
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { textbookCatalogueSchema, textbookSampleGroups } from "@erp/core/contracts/demo-textbook";
import { ma1Cvp, ma2StandardCost, textbookCatalogue } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { cvpZh } from "../../../web/src/management/cvp-labels.ts";
import { varianceZh } from "../../../web/src/management/variance-labels.ts";
import { type CompanyKey, companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { migrateFile } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("companies", name, started);
const log = diagnostics("companies");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const text = interpretLabels.zh;
const BANNER = "演示 / 练习数据，不是真实账务";
const EXPLAIN = `✦ ${companyZh["tb.explain"]}`;
let filename = "";
let address = "";

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "companies.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename, "TB08")).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;

async function createCompany(page: Page, code: string, name: string, sandbox: boolean) {
  await page.getByLabel(companyZh["co.code"], { exact: true }).fill(code);
  await page.getByLabel(companyZh["co.name"], { exact: true }).fill(name);
  if (sandbox) await page.getByLabel(companyZh["co.sandboxField"]).check();
  await button(page, companyZh["co.create"]).click();
}

type CompanyLabels = Readonly<Record<CompanyKey, string>>;
const samples = (page: Page, labels: CompanyLabels = companyZh) =>
  page.getByRole("table", { name: labels["tb.list"] });
const sampleRow = (page: Page, id: string, labels: CompanyLabels = companyZh) =>
  samples(page, labels)
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: new RegExp(`^${id} ·`, "u") }) });
const hostLink = (page: Page, id: string, code: string) =>
  sampleRow(page, id).getByRole("link", { name: code, exact: true });
/** UI-20 (D1257 ②): one row per sample, plus the header, one per section and one per chapter. */
async function expectGroupedRows(page: Page, origin: string) {
  const served = await (await fetch(`${origin}/api/v1/demo/textbook`)).json();
  const groups = textbookSampleGroups(textbookCatalogueSchema.parse(served).samples);
  const sections = new Set(groups.map(({ section }) => section)).size;
  const sampleHeaders = samples(page).getByRole("rowheader", { name: /^[A-Z]{2,4}-\d{1,2} ·/u });
  assert.equal(await sampleHeaders.count(), textbookCatalogue.length);
  assert.equal(
    await samples(page).getByRole("row").count(),
    1 + sections + groups.length + textbookCatalogue.length,
  );
}
/** UI-21 (D1267): the ✦ column header and every ✦ button, enabled or not. */
const STAR = "thead th:last-child, td:last-child > .btn";
const frameOf = (table: Locator) =>
  table.locator("xpath=ancestor::div[contains(@class, 'grid-wrap')]");
const fitsWidth = (element: Locator) =>
  element.evaluate((node) => ({ scroll: node.scrollWidth, client: node.clientWidth }));

/** UI-21 #3: the samples table's frame does not scroll sideways. */
async function expectNoSideScroll(table: Locator, name: string) {
  const { scroll, client } = await fitsWidth(frameOf(table));
  assert.ok(scroll <= client + 1, `${name}: the table scrolls sideways (${scroll} > ${client})`);
}

/** UI-21 #1–#2: beside the open panel the ✦ column shows whole, unscrolled and uncut. */
async function expectStarColumnInView(table: Locator, panel: Locator, name: string) {
  await expectInView(table, panel, name, STAR);
  const header = await fitsWidth(table.locator("thead th:last-child"));
  assert.ok(
    header.scroll <= header.client + 1,
    `${name}: the ✦ header is cut ${JSON.stringify(header)}`,
  );
  await expectNoSideScroll(table, name);
}

/** UI-21 #3: with the panel closed the table fits at 1440 and 1024 px, then restores 1440. */
async function expectFitsClosed(page: Page, table: Locator, name: string) {
  await expectNoSideScroll(table, `${name} 1440 closed`);
  await page.setViewportSize({ width: 1024, height: 1000 });
  await expectNoSideScroll(table, `${name} 1024 closed`);
  await page.setViewportSize({ width: 1440, height: 1000 });
}

/** S73 ④a a1: with the textbook companies listed, the main table's last column shows unscrolled. */
async function expectCompanyListFits(page: Page, labels: CompanyLabels, name: string) {
  const table = page.getByRole("table", { name: labels["co.list"] });
  await expectNoSideScroll(table, `${name} company list`);
  const frame = await frameOf(table).evaluate((node) => node.getBoundingClientRect().right);
  const lastColumn = await table
    .locator("tbody td:last-child > *")
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().right));
  assert.ok(lastColumn.length > 0, `${name}: the company list's last column`);
  for (const right of lastColumn)
    assert.ok(
      right <= frame,
      `${name}: the last column ends at ${right}, past the frame (${frame})`,
    );
}
const generatedText = (list: string) => companyZh["tb.generated"].replace("{list}", list);
const generatedList = (first: number) => {
  const code = (n: number) => `TB${String(n).padStart(2, "0")}`;
  return `${code(first)}（FA-1、FA-3、MA-4、FA-4）、${code(first + 1)}（FA-2、FA-5）、${code(first + 2)}（MA-3）`;
};

/** Opens the ✦ panel for `row` and sends the demo request; returns the panel and the body sent. */
async function explain(page: Page, row: Locator) {
  await button(row, EXPLAIN).click();
  const panel = page.getByRole("complementary", { name: text.title, exact: true });
  await visible(panel.getByText(aiStatusLabels.zh.demo).first());
  await visible(panel.getByText(text.scopes.scenario.summary));
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    button(panel, `✦ ${text.demoSend}`).click(),
  ]);
  return { panel, answer: panel.getByRole("article"), sent: sent.postDataJSON() };
}

async function expectInputs(page: Page, prefix: string, inputs: Readonly<Record<string, string>>) {
  for (const [key, value] of Object.entries(inputs))
    assert.equal(await page.locator(`#${prefix}-${key}`).inputValue(), value, key);
}

test("a sandbox company opens with the banner on every page; a repeated code shows the conflict", async () => {
  await runCase(zhRed("companies-sandbox"), async (page) => {
    await page.goto(`${address}/#/companies?company=DEFAULT`);
    await visible(page.getByRole("table", { name: companyZh["co.list"] }));
    assert.equal(await page.getByText(BANNER).count(), 0);
    await createCompany(page, "SB1", "Practice", true);
    await visible(page.getByText(BANNER));
    assert.match(page.url(), /#\/companies\?company=SB1$/u);
    await page.goto(`${address}/#/fx-rates?company=SB1`);
    await visible(page.getByText(BANNER));
    await page.goto(`${address}/#/companies?company=DEFAULT`);
    await visible(page.getByText(companyZh["co.selected"]));
    assert.equal(await page.getByText(BANNER).count(), 0);
    await createCompany(page, "DEFAULT", "Again", false);
    await visible(page.getByRole("alert").getByText(companyZh["co.conflict"]));
    assert.equal(
      await page.getByLabel(companyZh["co.name"], { exact: true }).inputValue(),
      "Again",
    );
  });
}, 60_000);

test("generate TB01–TB03, then AI explains FA-1 with the scenario scope in demo mode", async () => {
  await runCase(zhRed("companies-textbook"), async (page) => {
    await page.goto(`${address}/#/companies`);
    await button(page, companyZh["tb.generate"]).click();
    await visible(page.getByRole("status").getByText(generatedText(generatedList(1))));
    await visible(hostLink(page, "FA-1", "TB01"));
    await visible(page.getByText(BANNER));
    const { answer, sent } = await explain(page, sampleRow(page, "FA-1"));
    assert.deepEqual(sent, {
      company: "TB01",
      month: "2026-01",
      scope: { kind: "scenario", sample: "FA-1" },
      teaching: false,
      language: "zh",
    });
    await visible(answer.getByText(/^演示讲解/u));
    await visible(answer.getByText(text.boundary));
  });
}, 60_000);

test("FAMA-09: every catalogue sample is listed (calculator samples from FAMA-11 onward); FA-2 explained, MA-1 and MA-2 open prefilled; no writes", async () => {
  await runCase(zhRed("companies-textbook-all"), async (page) => {
    const commits = watchCommits(filename);
    try {
      const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
      await page.goto(`${address}/#/companies`);
      await visible(hostLink(page, "MA-3", "TB03"));
      const before = state();
      await button(page, companyZh["tb.generate"]).click();
      await visible(page.getByRole("status").getByText(generatedText(generatedList(4))));
      const generated = state();
      assert.notEqual(generated.hash, before.hash);
      assert.notEqual(generated.commits, before.commits);
      await expectGroupedRows(page, address);
      const ma18 = sampleRow(page, "MA-18");
      await visible(ma18);
      const href =
        (await ma18.getByRole("link", { name: "打开 MA-18" }).getAttribute("href")) ?? "";
      assert.equal(
        href.replace(/^(#\/[^?]+\?)company=TB\d{2}&/u, "$1"),
        "#/management/joint-products?sample=MA-18",
      );
      for (const [id, code] of [
        ["FA-1", "TB04"],
        ["FA-2", "TB05"],
        ["FA-3", "TB04"],
        ["MA-3", "TB06"],
        ["MA-4", "TB04"],
        ["FA-4", "TB04"],
        ["FA-5", "TB05"],
      ])
        await visible(hostLink(page, id, code));

      const { panel, answer, sent } = await explain(page, sampleRow(page, "FA-2"));
      assert.deepEqual(sent.scope, { kind: "scenario", sample: "FA-2" });
      assert.equal(sent.company, "TB05");
      await visible(answer.getByText(/1,120\.00/u).first());
      await expectStarColumnInView(samples(page), panel, "zh-red 1440 open");
      await button(panel, text.collapse).click();
      await expectFitsClosed(page, samples(page), "zh-red");
      await expectCompanyListFits(page, companyZh, "zh-red 1440 closed");

      await page.goto(`${address}/#/companies?company=TB04`);
      await sampleRow(page, "MA-1").getByRole("link", { name: "打开 MA-1" }).click();
      await visible(page.getByRole("table", { name: cvpZh["cvp.result"] }));
      assert.match(page.url(), /#\/management\/cvp\?company=TB04$/u);
      await expectInputs(page, "cvp", ma1Cvp.inputs);

      await page.goto(`${address}/#/companies?company=TB04`);
      await sampleRow(page, "MA-2").getByRole("link", { name: "打开 MA-2" }).click();
      await visible(page.getByRole("table", { name: varianceZh["variance.result"] }));
      assert.match(page.url(), /#\/management\/variance\?company=TB04$/u);
      await expectInputs(page, "variance", ma2StandardCost.inputs);
      await page.reload();
      await visible(page.locator("#variance-units"));
      assert.equal(
        await page.getByRole("table", { name: varianceZh["variance.result"] }).count(),
        0,
      );
      assert.deepEqual(state(), generated);
    } finally {
      commits.close();
    }
  });
}, 90_000);

test("UI-21: in en-green the ✦ column fits beside the open panel; at 390 px the table scrolls with a hint", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "companies-textbook-en",
      language: "en",
      theme: "green",
    },
    async (page) => {
      const en = interpretLabels.en;
      await page.goto(`${address}/#/companies?company=TB04`);
      const table = samples(page, companyEn);
      await button(sampleRow(page, "FA-1", companyEn), `✦ ${companyEn["tb.explain"]}`).click();
      const panel = page.getByRole("complementary", { name: en.title, exact: true });
      await visible(panel.getByText(en.scopes.scenario.summary));
      await expectStarColumnInView(table, panel, "en-green 1440 open");
      await button(panel, en.collapse).click();
      await expectFitsClosed(page, table, "en-green");
      await expectCompanyListFits(page, companyEn, "en-green 1440 closed");
      await page.setViewportSize({ width: 390, height: 844 });
      await expectNoOverflow(page, "en-green 390");
      assert.match((await frameOf(table).getAttribute("class")) ?? "", /\bscroll-hint\b/u);
    },
  );
}, 60_000);

test("a generation that fails after creating TB08 names it; the next click creates TB09", async () => {
  await runCase(zhRed("companies-textbook-incomplete"), async (page) => {
    await page.goto(`${address}/#/companies`);
    await visible(hostLink(page, "FA-1", "TB04"));
    await button(page, companyZh["tb.generate"]).click();
    const incomplete =
      companyZh["tb.incomplete"].replace("{code}", "TB08") +
      companyZh["tb.completed"].replace("{list}", "TB07");
    await visible(page.getByRole("alert").getByText(incomplete));
    await visible(hostLink(page, "FA-1", "TB07"));
    await visible(page.getByRole("table", { name: companyZh["co.list"] }).getByText("TB08"));
    await button(page, companyZh["tb.generate"]).click();
    await visible(page.getByRole("status").getByText(generatedText(generatedList(9))));
    await visible(hostLink(page, "FA-1", "TB09"));
    assert.equal(await page.getByText(incomplete).count(), 0);
  });
}, 60_000);

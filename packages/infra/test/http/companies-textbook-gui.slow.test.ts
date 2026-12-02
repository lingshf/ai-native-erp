// FAMA-02b AC2–AC3 (D842, D848): the companies page in real Chrome over a real demo-AI server.
// A sandbox company created in the form opens with the resident banner, which follows it to other
// pages; a repeated code shows the server's conflict. One click generates TB01, whose FA-1 sample
// has "✦ 让 AI 讲解这个例子": the scripted answer comes back for exactly the scenario scope. Posting
// fails for TB02 after it was created (D856 ⑪): the page names TB02, which stays in the list.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { companyZh } from "../../../web/src/ui/company-labels.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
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
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "companies.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename, "TB02")).listen();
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

test("generate TB01, then AI explains FA-1 with the scenario scope in demo mode", async () => {
  await runCase(zhRed("companies-textbook"), async (page) => {
    await page.goto(`${address}/#/companies`);
    await button(page, companyZh["tb.generate"]).click();
    const samples = page.getByRole("region", { name: "TB01 · 教学样例" });
    await visible(samples);
    await visible(page.getByText(BANNER));
    await button(samples, `✦ ${companyZh["tb.explain"]}`).click();
    const panel = page.getByRole("complementary", { name: text.title, exact: true });
    await visible(panel.getByText(aiStatusLabels.zh.demo).first());
    await visible(panel.getByText(text.scopes.scenario.summary));
    const [sent] = await Promise.all([
      page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
      button(panel, `✦ ${text.demoSend}`).click(),
    ]);
    assert.deepEqual(sent.postDataJSON(), {
      company: "TB01",
      month: "2026-01",
      scope: { kind: "scenario", sample: "FA-1" },
      teaching: false,
      language: "zh",
    });
    const answer = panel.getByRole("article");
    await visible(answer.getByText(/^演示讲解/u));
    await visible(answer.getByText(text.boundary));
  });
}, 60_000);

test("a generation that fails after creating TB02 names it; the next click creates TB03", async () => {
  await runCase(zhRed("companies-textbook-incomplete"), async (page) => {
    await page.goto(`${address}/#/companies`);
    await visible(page.getByRole("region", { name: "TB01 · 教学样例" }));
    await button(page, companyZh["tb.generate"]).click();
    const incomplete = companyZh["tb.incomplete"].replace("{code}", "TB02");
    await visible(page.getByRole("alert").getByText(incomplete));
    await visible(page.getByRole("region", { name: "TB02 · 教学样例" }));
    await visible(page.getByRole("table", { name: companyZh["co.list"] }).getByText("TB02"));
    await button(page, companyZh["tb.generate"]).click();
    await visible(page.getByRole("region", { name: "TB03 · 教学样例" }));
    assert.equal(await page.getByText(incomplete).count(), 0);
  });
}, 60_000);

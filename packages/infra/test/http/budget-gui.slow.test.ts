// FAMA-08 (D861, AC8/AC10): the budget vs actual page in real Chrome over a real demo-AI server, on
// FA-1's posted January. The demo AI drafts February from January's actual with no write until Save
// (all-table hash and data_version unchanged, D859 carry-over); MA-4's January budget shows three
// unfavourable variances and "✦ AI 解读差异" sends only the saved budget. Cells are reachable by Tab.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { budgetDraftLabels } from "../../../web/src/management/budget-ai-labels.ts";
import { budgetEn, budgetZh } from "../../../web/src/management/budget-labels.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import {
  type Call,
  createSampleCompany,
  httpCall,
  migrateFile,
  postStep,
} from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA1";
const phase: Phase = (name, started) => guiPhase("budget", name, started);
const log = diagnostics("budget");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const zh = budgetZh;
const draft = budgetDraftLabels.zh;
let address = "";
let call: Call;
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "budget.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
  await createSampleCompany(call, COMPANY, sample);
  for (const step of sample.steps) await postStep(call, COMPANY, step);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const options = (name: string, language: "zh" | "en") =>
  ({ launching: harness.launching, phase, log, name, language, theme: "red" }) as const;
const cell = (page: Page, code: string, word: string = zh["budget.budget"]) =>
  page.getByRole("textbox", { name: new RegExp(`^${code} .* ${word}$`, "u") });
const row = (page: Page, name: RegExp) => page.getByRole("table").getByRole("row", { name });
const open = (page: Page, month: string) =>
  page.goto(`${address}/#/management/budget?company=${COMPANY}&month=${month}`);

/** February from the demo sentence: 4000 = 13,000 × 1.1, 5300 = January's 8,700; nothing written. */
async function draftFebruary(page: Page) {
  const commits = watchCommits(filename);
  onTestFinished(commits.close);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  await open(page, "2026-02");
  await visible(cell(page, "4000"));
  const baseline = state();
  await button(page, `✦ ${zh["budget.aiDraft"]}`).click();
  const panel = page.getByRole("region", { name: `✦ ${draft.title}`, exact: true });
  await visible(panel.getByText(draft.summary));
  await panel.getByRole("textbox").fill(draft.example);
  await button(panel, `✦ ${draft.send}`).click();
  await visible(row(page, /^4000/u).getByText(`✦ ${zh["budget.aiCandidate"]}`));
  assert.equal(await cell(page, "4000").inputValue(), "14300.00");
  assert.equal(await cell(page, "5300").inputValue(), "8700.00");
  assert.deepEqual(state(), baseline, "an AI candidate must not write");
  page.once("dialog", (dialog) => {
    assert.equal(dialog.message(), zh["budget.leave"]);
    void dialog.dismiss();
  });
  await page.getByRole("link", { name: "本量利分析" }).click();
  assert.match(page.url(), /#\/management\/budget\?/u);
  assert.equal(await cell(page, "4000").inputValue(), "14300.00");
  assert.deepEqual(state(), baseline, "filling and staying must not write");
  await button(page, zh["budget.save"]).click();
  await visible(page.getByRole("status").filter({ hasText: "已保存，修订号 1。" }));
  const after = state();
  assert.ok(after.hash !== baseline.hash && after.commits !== baseline.commits, "Save writes");
  const saved = await call("GET", `/api/v1/ma/budgets?company=${COMPANY}&month=2026-02`);
  const amounts = new Map(
    saved.rows.map((r: { account: string; amount: string }) => [r.account, r.amount]),
  );
  assert.equal(saved.revision, 1);
  assert.equal(amounts.get("4000"), "14300.00");
  assert.equal(amounts.get("5300"), "8700.00");
}

/** MA-4 typed with the keyboard: Tab leaves a cell for the next, Enter on Save saves. */
async function budgetJanuary(page: Page) {
  await page.getByLabel(zh["budget.month"], { exact: true }).fill("2026-01");
  await visible(cell(page, "4000"));
  await cell(page, "4000").fill("15000.00");
  await page.keyboard.press("Tab");
  const next = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  assert.match(next ?? "", new RegExp(` ${zh["budget.budget"]}$`, "u"));
  assert.doesNotMatch(next ?? "", /^4000 /u);
  await cell(page, "5300").fill("8000.00");
  await button(page, zh["budget.save"]).focus();
  await page.keyboard.press("Enter");
  await visible(page.getByRole("status").filter({ hasText: "已保存，修订号 1。" }));
  const text = (name: RegExp) => row(page, name).textContent();
  assert.match((await text(/^4000/u)) ?? "", /13,000\.00−2,000\.00−13\.33不利$/u);
  assert.match((await text(/^5300/u)) ?? "", /8,700\.00700\.008\.75不利$/u);
  assert.equal(await text(/^利润/u), "利润7,000.004,300.00−2,700.00−38.57不利");
}

test("AC8: AI drafts February unsaved, MA-4 January shows three unfavourable, AI interprets (zh)", async () => {
  await runCase(options("budget-ma4", "zh"), async (page) => {
    await draftFebruary(page);
    await budgetJanuary(page);
    const text = interpretLabels.zh;
    await button(page, `✦ ${zh["budget.explain"]}`).click();
    const panel = page.getByRole("complementary", { name: text.title, exact: true });
    await visible(panel.getByText(text.scopes.budget.summary));
    const [sent] = await Promise.all([
      page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
      button(panel, `✦ ${text.demoSend}`).click(),
    ]);
    assert.deepEqual(sent.postDataJSON().scope, { kind: "budget" });
    const answer = panel.getByRole("article");
    await visible(answer.getByText(/^演示解读/u));
    await visible(answer.getByText(text.boundary));
  });
}, 60_000);

test("AC10: the page speaks English and every assessment is a word", async () => {
  await runCase(options("budget-en", "en"), async (page) => {
    const january = `/api/v1/ma/budgets?company=${COMPANY}&month=2026-01`;
    const { revision } = await call("GET", january);
    if (revision === 0)
      await call("PUT", "/api/v1/ma/budgets", {
        company: COMPANY,
        month: "2026-01",
        revision,
        rows: [
          { account: "4000", amount: "15000.00" },
          { account: "5300", amount: "8000.00" },
        ],
      });
    await open(page, "2026-01");
    await visible(page.getByRole("heading", { name: budgetEn["budget.title"] }));
    await visible(cell(page, "4000", budgetEn["budget.budget"]));
    const verdicts = await page
      .getByRole("table")
      .locator(".budget-unfavourable")
      .allTextContents();
    assert.ok(verdicts.length >= 3);
    for (const verdict of verdicts) assert.equal(verdict, budgetEn["budget.verdict.unfavourable"]);
    await visible(button(page, `✦ ${budgetEn["budget.explain"]}`));
    await visible(button(page, `✦ ${budgetEn["budget.aiDraft"]}`));
  });
}, 60_000);

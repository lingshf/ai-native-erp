// AI-13 (D906) AC6: on the production server (executorAiReads over the Worker) and FA-2's posted
// month (晴川学校 owes 847.60 on FA-2-2), a receipt prompt in the Ctrl+K command bar shows the
// settlement card (FA-2-2 settled 500.00 in part) and "填入核销（不保存）" fills the settlement page
// under a new payment id, marked "filled by AI". Nothing is written until the user's own preview
// and save (the all-table hash and a separately held data_version stay equal, then both move).
// A plain visit loads no fill chunk; a draft with items is replaced only after a confirm.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Dialog, Page } from "playwright";
import { fa2Merchandising as sample } from "@erp/core/textbook";
import { aiCommandLabels } from "../../../web/src/ai-command/ai-command-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { button, type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { httpCall, migrateFile } from "../support/textbook-http.ts";
import { setupTradeCompany } from "../support/textbook-trade.ts";
import { runTradeSteps } from "../support/textbook-trade-steps.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA2";
const phase: Phase = (name, started) => guiPhase("ai-settlement-fill", name, started);
const log = diagnostics("ai-settlement-fill");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
let filename = "";
const filled = {
  zh: "✦ 这些内容由 AI 填写，请核对后保存",
  en: "✦ AI filled this in. Review it, then save.",
};

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "ai-settlement.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  const call = httpCall(address);
  await setupTradeCompany(call, COMPANY, sample);
  await runTradeSteps(call, COMPANY, sample);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const options = (name: string, language: "zh" | "en", theme: "red" | "green") =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

/** The settlement page, then the command bar over it with a receipt for 晴川学校 in January. */
async function askReceipt(page: Page, language: "zh" | "en", request: string) {
  const text = aiCommandLabels[language];
  await page.keyboard.press("Control+K");
  const bar = page.getByRole("dialog", { name: text.title, exact: true });
  await visible(bar);
  await bar.getByLabel(text.month, { exact: true }).fill("2026-01");
  await bar.getByLabel(text.prompt, { exact: true }).fill(request);
  await button(bar, `✦ ${aiStatusLabels[language].send}`).click();
  const card = bar.getByRole("region", { name: text.settlementAR, exact: true });
  await visible(card);
  return { bar, card };
}
const openPage = (page: Page) => page.goto(`${address}/#/trade-settlements?company=${COMPANY}`);
const item = (page: Page, t: T) =>
  page.getByRole("checkbox", { name: `${t("tset.select")} FA-2-2`, exact: true });

test("AC6: a receipt fills the settlement page without writing; the user's save writes", async () => {
  const text = aiCommandLabels.zh;
  await runCase(options("ai-settlement-fill-zh", "zh", "red"), async (page, t) => {
    const commits = watchCommits(filename);
    onTestFinished(commits.close);
    const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
    const chunks: string[] = [];
    page.on("request", (request) => chunks.push(request.url()));
    const baseline = state();
    await openPage(page);
    await visible(page.locator("#tset-party"));
    assert.equal(chunks.filter((url) => url.includes("settlement-ai-fill")).length, 0);

    const { bar, card } = await askReceipt(page, "zh", "收到晴川学校货款 500");
    const row = card.getByRole("row", { name: /FA-2-2/u });
    assert.match((await row.textContent()) ?? "", /847\.60.*500\.00.*部分/u);
    await button(card, text.fillSettlement).click();
    await bar.waitFor({ state: "detached" });
    await visible(page.getByText(filled.zh));
    assert.ok(chunks.some((url) => url.includes("settlement-ai-fill")));
    assert.equal(await page.locator("#tset-side").inputValue(), "AR");
    assert.equal(await page.locator("#tset-party").inputValue(), "QINGCHUAN");
    assert.equal(await page.locator("#tset-accountingDate").inputValue(), "2026-01-31");
    assert.ok(await item(page, t).isChecked());
    const amount = page.getByRole("spinbutton", { name: `${t("tset.amount")} FA-2-2` });
    assert.equal(await amount.inputValue(), "50000");
    assert.deepEqual(state(), baseline, "a fill must not write");

    // Positive control: the user's own preview and save write.
    await button(page, t("tinv.preview")).click();
    await visible(page.getByRole("region", { name: t("tset.result") }));
    assert.deepEqual(state(), baseline, "a preview must not write");
    await button(page, t("tset.confirm")).click();
    await visible(page.getByRole("status").filter({ hasText: "TRADE-PAY:" }));
    const after = state();
    assert.ok(after.hash !== baseline.hash && after.commits !== baseline.commits, "Save writes");
  });
}, 90_000);

test("AC6: in English, a draft with items is replaced only after a confirm; a cancel keeps it", async () => {
  const text = aiCommandLabels.en;
  await runCase(options("ai-settlement-keep-en", "en", "green"), async (page, t) => {
    const seen: string[] = [];
    page.on("dialog", (dialog: Dialog) => {
      seen.push(dialog.message());
      void dialog.dismiss();
    });
    await openPage(page);
    await page.locator("#tset-side").selectOption("AR");
    await page.locator("#tset-party").fill("QINGCHUAN");
    await item(page, t).check();
    const amount = page.getByRole("spinbutton", { name: `${t("tset.amount")} FA-2-2` });
    const typed = await amount.inputValue();
    const { bar, card } = await askReceipt(page, "en", "Received 300 from 晴川学校");
    assert.match((await card.textContent()) ?? "", /300\.00/u);
    await button(card, text.fillSettlement).click();
    await bar.waitFor({ state: "detached" });
    await vi.waitFor(() => assert.equal(seen.length, 1), { timeout: 10_000 });
    assert.equal(seen[0], "Replace the current settlement draft with the AI candidate?");
    assert.equal(await page.getByText(filled.en).count(), 0);
    assert.ok(await item(page, t).isChecked());
    assert.equal(await amount.inputValue(), typed);
  });
}, 90_000);

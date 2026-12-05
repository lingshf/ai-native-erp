// AI-13 (D906) AC6/AC8: on the production server (executorAiReads over the Worker) and FA-2's
// posted month plus one more sale (晴川学校 owes 847.60 on FA-2-2, due 02-09, and 2,034.00 on FA-2-7,
// due 02-19), a receipt of 1,000 in the Ctrl+K command bar shows a two-row settlement card (FA-2-2
// in full, FA-2-7 152.40 in part); Tab reaches "填入核销（不保存）" and Enter fills both rows into
// the settlement page under a new payment id, marked "filled by AI". Nothing is written until
// the user's own preview and save (the all-table hash and a separately held data_version stay
// equal, then both move).
// A plain visit loads no fill chunk; a draft with items is replaced only after a confirm.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Dialog, Locator, Page } from "playwright";
import { type TextbookInvoiceStep, fa2Merchandising as sample } from "@erp/core/textbook";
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
/** A second open sale for 晴川学校 (30-day terms), so a receipt can settle two items; it stays
 * open after the zh case's save, so the en case does not depend on test order. */
const secondSale: TextbookInvoiceStep = {
  id: "7",
  kind: "invoice",
  date: "2026-01-20",
  side: "AR",
  party: "QINGCHUAN",
  quantity: "60",
  unitPrice: "30",
  net: "1800.00",
  tax: "234.00",
  gross: "2034.00",
  dueDate: "2026-02-19",
};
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
  await runTradeSteps(call, COMPANY, sample, [...sample.steps, secondSale]);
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
const item = (page: Page, t: T, externalNo: string) =>
  page.getByRole("checkbox", { name: `${t("tset.select")} ${externalNo}`, exact: true });
const amountOf = (page: Page, t: T, externalNo: string) =>
  page.getByRole("spinbutton", { name: `${t("tset.amount")} ${externalNo}`, exact: true });

/** AC8: Tab (at most 40 presses) must reach `target`; then Enter activates it. */
async function tabAndEnter(page: Page, target: Locator) {
  for (let presses = 0; presses < 40; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      await page.keyboard.press("Enter");
      return;
    }
    await page.keyboard.press("Tab");
  }
  assert.fail("Tab never reached the fill button");
}

test("AC6/AC8: Tab and Enter fill a two-row receipt without writing; the user's save writes", async () => {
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

    const { bar, card } = await askReceipt(page, "zh", "收到晴川学校货款 1000");
    const rows = await card.getByRole("row").allTextContents();
    assert.deepEqual(rows.slice(1), [
      "FA-2-22026-02-09847.60847.60",
      `FA-2-72026-02-192,034.00152.40 ${text.partial}`,
    ]);
    await tabAndEnter(page, button(card, text.fillSettlement));
    await bar.waitFor({ state: "detached" });
    await visible(page.getByText(filled.zh));
    assert.ok(chunks.some((url) => url.includes("settlement-ai-fill")));
    assert.equal(await page.locator("#tset-side").inputValue(), "AR");
    assert.equal(await page.locator("#tset-party").inputValue(), "QINGCHUAN");
    assert.equal(await page.locator("#tset-accountingDate").inputValue(), "2026-01-31");
    for (const [externalNo, minor] of [
      ["FA-2-2", "84760"],
      ["FA-2-7", "15240"],
    ]) {
      assert.ok(await item(page, t, externalNo).isChecked(), externalNo);
      assert.equal(await amountOf(page, t, externalNo).inputValue(), minor, externalNo);
    }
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
    await item(page, t, "FA-2-7").check();
    const amount = amountOf(page, t, "FA-2-7");
    const typed = await amount.inputValue();
    const { bar, card } = await askReceipt(page, "en", "Received 300 from 晴川学校");
    assert.match((await card.textContent()) ?? "", /300\.00/u);
    await button(card, text.fillSettlement).click();
    await bar.waitFor({ state: "detached" });
    await vi.waitFor(() => assert.equal(seen.length, 1), { timeout: 10_000 });
    assert.equal(seen[0], "Replace the current settlement draft with the AI candidate?");
    assert.equal(await page.getByText(filled.en).count(), 0);
    assert.ok(await item(page, t, "FA-2-7").isChecked());
    assert.equal(await amount.inputValue(), typed);
  });
}, 90_000);

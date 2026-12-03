// AI-08 (D866, AC5/AC7/AC8): the settlement page in real Chrome over a real demo-AI server, on
// FA-2's posted month (晴川学校 owes 847.60 on FA-2-2). "✦ AI 建议核销" for 500.00 fills the
// selection with no write (all-table hash and a separate connection's data_version unchanged);
// the user's own preview and save then write, the positive control. Esc returns to the button.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { fa2Merchandising as sample } from "@erp/core/textbook";
import { settlementAiLabels } from "../../../web/src/trade-settlements/settlement-ai-labels.ts";
import { button, type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { type Call, httpCall, migrateFile } from "../support/textbook-http.ts";
import { setupTradeCompany } from "../support/textbook-trade.ts";
import { runTradeSteps } from "../support/textbook-trade-steps.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA2";
const DATE = "2026-01-31";
const phase: Phase = (name, started) => guiPhase("settlement-ai", name, started);
const log = diagnostics("settlement-ai");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
let call: Call;
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "settlement-ai.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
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

/** Opens the receipt for 晴川学校 dated `DATE`, the AR item FA-2-2 listed. */
async function openReceipt(page: Page, t: T) {
  await page.goto(`${address}/#/trade-settlements?company=${COMPANY}`);
  await page.locator("#tset-side").selectOption("AR");
  await page.locator("#tset-party").fill("QINGCHUAN");
  for (const field of ["accountingDate", "documentDate", "taxDate"])
    await page.locator(`#tset-${field}`).fill(DATE);
  await visible(page.getByRole("checkbox", { name: `${t("tset.select")} FA-2-2`, exact: true }));
}

test("AC5/AC7: a suggestion fills the selection without writing; the user's save writes", async () => {
  const text = settlementAiLabels.zh;
  await runCase(options("settlement-ai-zh", "zh", "red"), async (page, t) => {
    const commits = watchCommits(filename);
    onTestFinished(commits.close);
    const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
    await openReceipt(page, t);
    const baseline = state();
    const open = button(page, `✦ ${text.title}`);
    await open.click();
    const panel = page.getByRole("region", { name: `✦ ${text.title}`, exact: true });
    await visible(panel.getByText(text.summary));
    assert.equal(await panel.getByLabel(text.date).inputValue(), DATE);
    await panel.getByLabel(text.amount).fill("500.00");
    await panel.getByLabel(text.amount).press("Enter");
    await visible(panel.getByRole("cell", { name: "FA-2-2" }));
    await visible(panel.getByRole("cell", { name: "500.00" }).first());
    await button(panel, text.apply).focus();
    await page.keyboard.press("Enter");
    const notice = page.locator(".tset-entry > *").first();
    await visible(notice.getByText("由 AI 建议，请核对后再预览和保存"));
    const amount = page.getByRole("spinbutton", { name: `${t("tset.amount")} FA-2-2` });
    assert.equal(await amount.inputValue(), "50000");
    assert.ok(await page.getByRole("checkbox", { name: `${t("tset.select")} FA-2-2` }).isChecked());
    assert.deepEqual(state(), baseline, "a suggestion put into the selection must not write");
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
    assert.equal(await open.evaluate((element) => element === document.activeElement), true);
    await visible(notice.getByText("由 AI 建议，请核对后再预览和保存"));
    await button(page, t("tinv.preview")).click();
    await visible(page.getByRole("region", { name: t("tset.result") }));
    assert.deepEqual(state(), baseline, "a preview must not write");
    await button(page, t("tset.confirm")).click();
    await visible(page.getByRole("status").filter({ hasText: "TRADE-PAY:" }));
    const after = state();
    assert.ok(after.hash !== baseline.hash && after.commits !== baseline.commits, "Save writes");
    const items = await call(
      "GET",
      `/api/v1/trade/open-items?company=${COMPANY}&party=QINGCHUAN&limit=100`,
    );
    const item = items.items.find((row: { externalNo: string }) => row.externalNo === "FA-2-2");
    assert.equal(item?.remainingGross, 34760);
  });
}, 60_000);

test("AC8: the page speaks English on the green theme", async () => {
  const text = settlementAiLabels.en;
  await runCase(options("settlement-ai-en", "en", "green"), async (page, t) => {
    await openReceipt(page, t);
    await button(page, `✦ ${text.title}`).click();
    const panel = page.getByRole("region", { name: `✦ ${text.title}`, exact: true });
    await visible(panel.getByText(text.summary));
    await visible(panel.getByLabel(text.amount));
    await visible(button(panel, `✦ ${text.send}`));
  });
}, 60_000);

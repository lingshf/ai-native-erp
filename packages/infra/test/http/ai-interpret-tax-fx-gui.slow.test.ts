// AI-12 AC7/AC8 (D893, D894): the tax page's and the revaluation history's "✦ AI 解读" in real
// Chrome over real demo-AI servers. Each sends its scope and shows a demo answer computed from the
// numbers sent; neither writes (all-table hash and PRAGMA data_version from an independent
// connection). Confirming the tax statement and cancelling the run right after are the positive
// controls.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { fxRevaluationText } from "../../../web/src/ui/fx-revaluation-labels.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { fxRevaluationSteps } from "../support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { seedTaxTemplate, taxSettlementApp } from "../support/tax-settlement-app.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { diagnostics, guiPhase } from "../support/trade-gui-scenario.ts";

const phase: Phase = (name, started) => guiPhase("ai-interpret-tax-fx", name, started);
const log = diagnostics("ai-interpret-tax-fx");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const ai = interpretLabels.zh;
const fx = fxRevaluationText("zh");
const files = { tax: "", fx: "" };
const addresses = { tax: "", fx: "" };
let runId = "";

/** Output 20.00 and input 7.00 in 2026-09 on a configured tax ledger. */
async function seedTax(filename: string) {
  await seedTaxTemplate(filename);
  const ledger = taxSettlementApp(filename);
  try {
    await ledger.configure();
    await ledger.sale("2026-09-10", 2000);
    await ledger.purchase("2026-09-12", 700);
  } finally {
    await ledger.close();
  }
}

/** A USD 1,000.00 receivable at 0.90, revalued at the 07-31 closing rate 0.92 (gain 20.00). */
async function seedFx(filename: string) {
  await seedFxSettlementTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const steps = fxRevaluationSteps({ ledger: { filename, journals, service }, store });
    await steps.saveSettings(1, "2026-07-01");
    await steps.receivable("2026-07-02", "0.9");
    await steps.closing("2026-07-31", "0.92");
    const { runId: id } = (await steps.revalue("items", "2026-07-31")).receipt;
    assert.ok(id);
    return id;
  } finally {
    await store.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  files.tax = join(harness.directory, "ai-interpret-tax.sqlite");
  files.fx = join(harness.directory, "ai-interpret-fx.sqlite");
  await seedTax(files.tax);
  runId = await seedFx(files.fx);
  phase("database", started);
  addresses.tax = await (await serveFile(harness.webRoot, servers, files.tax)).listen();
  addresses.fx = await (await serveFile(harness.webRoot, servers, files.fx)).listen();
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const taxAnswer = /销项税 20\.00 减进项税 7\.00，本期结算额 13\.00/u;
const fxAnswer = /2026-07-31 重估 1 个对象，收益 20\.00、损失 0\.00/u;
const panel = (page: Page) => page.getByRole("complementary", { name: ai.title, exact: true });

/** Watches `filename` for any write: all-table hash and data_version from its own connection. */
function noWrites(filename: string) {
  const commits = watchCommits(filename);
  onTestFinished(commits.close);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  const before = state();
  return {
    unchanged: () => assert.deepEqual(state(), before, "interpreting writes nothing"),
    changed: () => {
      const after = state();
      assert.ok(
        after.hash !== before.hash && after.commits !== before.commits,
        "confirming writes",
      );
    },
  };
}

/** Interprets with Enter on `opener`, checks the scope and the answer, and leaves with Esc. */
async function interpret(page: Page, opener: Locator, scope: object, expected: RegExp) {
  await opener.focus();
  await opener.press("Enter");
  await visible(panel(page));
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    button(panel(page), `✦ ${ai.demoSend}`).click(),
  ]);
  assert.deepEqual(sent.postDataJSON().scope, scope);
  const answer = panel(page).getByRole("article");
  await visible(answer.getByText(/^演示解读/u));
  await visible(answer.getByText(expected));
  await panel(page).getByLabel(ai.question).focus();
  await page.keyboard.press("Escape");
  await panel(page).waitFor({ state: "detached" });
  assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
}

test("the tax period is interpreted with no write; confirming the statement then writes", async () => {
  await runCase(zhRed("ai-interpret-tax"), async (page) => {
    const watch = noWrites(files.tax);
    await page.goto(`${addresses.tax}/#/tax-settlements?period=2026-09`);
    await interpret(page, button(page, "✦ AI 解读"), { kind: "taxStatement" }, taxAnswer);
    watch.unchanged();
    const ledger = taxSettlementApp(files.tax);
    try {
      await ledger.settle("2026-09", "2026-09-30");
    } finally {
      await ledger.close();
    }
    watch.changed();
  });
}, 90_000);

test("a revaluation run is interpreted with no write; cancelling it then writes", async () => {
  await runCase(zhRed("ai-interpret-fx"), async (page) => {
    const watch = noWrites(files.fx);
    await page.clock.setFixedTime(new Date("2026-07-31T12:00:00Z"));
    await page.goto(`${addresses.fx}/#/fx-revaluations`);
    const history = page.getByRole("table", { name: fx("fx.history") });
    await history.getByRole("button", { name: fx("fx.lines") }).click();
    const lines = page.getByRole("region", { name: fx("fx.lines.title", { runId }) });
    const opener = button(lines, "✦ AI 解读");
    await visible(opener);
    await interpret(page, opener, { kind: "fxRevaluation", runId }, fxAnswer);
    watch.unchanged();
    const store = createMasterDataStore({ filename: files.fx });
    try {
      const journals = new JournalService(store, journalTools);
      const service = new TradeDocumentService(store, journals, journalTools);
      const env = { ledger: { filename: files.fx, journals, service }, store };
      await fxRevaluationSteps(env).cancelRun(runId, "2026-07-31");
    } finally {
      await store.close();
    }
    watch.changed();
  });
}, 90_000);

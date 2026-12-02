// AI-05 (D839): the home "needs attention" card in real Chrome over a real demo-AI server. A USD
// receivable in the earliest open month (the card's default) shows as the net foreign-currency
// exposure; "✦ 问 AI" sends only the item's category and currency, and its link opens the trade report.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { insightsText } from "../../../web/src/home-insights/insights-labels.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { fxRevaluationSteps } from "../support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("insights", name, started);
const log = diagnostics("insights");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const text = interpretLabels.zh;
const t = insightsText("zh");
let address = "";

async function seedLedger(filename: string) {
  await seedFxSettlementTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    await fxRevaluationSteps({ ledger: { filename, journals, service }, store }).receivable(
      "2026-01-02",
      "0.9",
    );
  } finally {
    await store.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "insights.sqlite");
  await seedLedger(filename);
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;

test("the card lists the USD exposure, links to the trade report and asks AI by category", async () => {
  await runCase(zhRed("insights-card"), async (page) => {
    await page.goto(`${address}/#/`);
    const card = page.getByRole("region", { name: new RegExp(`^${t.heading}`, "u") });
    const item = card.getByRole("listitem").filter({ hasText: t.categories.fxExposure });
    await visible(item);
    assert.match((await card.getByRole("heading").textContent()) ?? "", /2026-01$/u);
    assert.match((await item.textContent()) ?? "", /1 项 · 1000\.00 USD/u);
    const [sent] = await Promise.all([
      page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
      (async () => {
        await button(item, `✦ ${t.ask}`).click();
        const panel = page.getByRole("complementary", { name: text.title, exact: true });
        await visible(panel.getByText(text.scopes.insight.summary));
        await button(panel, `✦ ${text.demoSend}`).click();
      })(),
    ]);
    assert.deepEqual(sent.postDataJSON().scope, {
      kind: "insight",
      category: "fxExposure",
      currency: "USD",
    });
    const answer = page
      .getByRole("complementary", { name: text.title, exact: true })
      .getByRole("article");
    await visible(answer.getByText(/^演示讲解/u));
    await page.keyboard.press("Escape");
    await item.getByRole("link", { name: t.categories.fxExposure }).click();
    await page.waitForURL(/#\/trade-reports\?/u);
  });
}, 60_000);

// FAMA-01 (D848, acceptance item 4): FA-1's AI touchpoint in real Chrome with AI_PROVIDER=demo.
// Every other step is posted over HTTP; on the journals page the demo AI drafts step 5 from the
// sample's prompt, the candidate is adopted (fill only) and the test saves and confirms it. The
// trials, statements and close then equal the sample's hand-calculated constants, as in
// scenarios/textbook/fa1-service-cycle.test.ts.
// FAMA-05 (D859, AC6): FA-2's AI touchpoint fills an AP invoice from the command bar with no
// write until the test saves it: the all-table hash and PRAGMA data_version (the served file's
// connections live in SqliteExecutor workers, so commits are watched instead of total_changes()).
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { fa1ServiceCycle as sample, fa2Merchandising as fa2 } from "@erp/core/textbook";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { askTyped, bar, filledText, text } from "../support/ai-command-gui.ts";
import {
  button,
  clickAndAwaitPost,
  type Phase,
  runCase,
  type T,
  visible,
} from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { expectCycleResults } from "../support/textbook-expect.ts";
import {
  type Call,
  createSampleCompany,
  httpCall,
  migrateFile,
  postStep,
} from "../support/textbook-http.ts";
import { setupTradeCompany } from "../support/textbook-trade.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA1";
const FA2 = "FA2";
const phase: Phase = (name, started) => guiPhase("textbook", name, started);
const log = diagnostics("textbook");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const touchpoint = sample.steps.find(({ id }) => id === sample.aiTouchpoint.step);
let address = "";
let call: Call;
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "textbook.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
  await createSampleCompany(call, COMPANY, sample);
  for (const step of sample.steps) if (step !== touchpoint) await postStep(call, COMPANY, step);
  await setupTradeCompany(call, FA2, fa2);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** New journal dated on the step's day, then the demo AI drafts it from the sample's prompt. */
async function draftWithAi(page: Page, t: T) {
  await page.goto(`${address}/#/journals?company=${COMPANY}`);
  await button(page, t("journal.new")).click();
  await page.getByLabel(t("journal.date"), { exact: true }).fill(touchpoint?.date ?? "");
  const panel = page.getByRole("region", { name: t("ai.title"), exact: true });
  await panel.getByLabel(t("ai.prompt"), { exact: true }).fill(sample.aiTouchpoint.prompt);
  await button(panel, aiStatusLabels.zh.send).click();
  const adopt = button(panel, t("ai.adopt"));
  await visible(adopt);
  await adopt.click();
}

test("FA-1 step 5 drafted by the demo AI on the journals page; the month still matches (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "textbook-fa1-ai",
      language: "zh",
      theme: "red",
    },
    async (page, t) => {
      await draftWithAi(page, t);
      await button(page, t("journal.save")).click();
      await visible(page.getByRole("status").filter({ hasText: t("journal.saved") }));
      await button(page, t("journal.preview")).click();
      const dialog = page.getByRole("dialog", { name: t("journal.previewTitle") });
      await visible(dialog);
      await clickAndAwaitPost(
        button(dialog, t("journal.confirm")),
        /^\/api\/v1\/journals\/confirm$/,
      );
    },
  );
  await expectCycleResults(call, COMPANY, sample);
}, 60_000);

/** The FA-2 candidate card (AP, party, line, 13% tax) and the unsaved invoice it fills. */
async function expectFa2Candidate(page: Page, t: T) {
  const card = await askTyped(page, fa2.aiTouchpoint.prompt, text.AP);
  const [, line] = await card.getByRole("row").allTextContents();
  assert.equal(line, "NOTEBOOK20010");
  await visible(card.getByText(`${text.party}: YUANSHAN · CNY`));
  await visible(card.getByText(`${text.tax} 260.00 · ${text.gross} 2,260.00`, { exact: false }));
  await button(card, text.fillInvoice).click();
  await bar(page).waitFor({ state: "detached" });
  await visible(page.getByText(filledText));
  assert.match(page.url(), new RegExp(`#/trade-invoices\\?company=${FA2}`, "u"));
  const field = (key: Parameters<T>[0], line = "") =>
    page.getByLabel(line ? `${t(key)} ${line}` : t(key), { exact: true });
  const read = async (key: Parameters<T>[0], line?: string) => field(key, line).inputValue();
  assert.deepEqual(
    [
      await read("tinv.side"),
      await read("tinv.party"),
      await read("tinv.product", "L1"),
      await read("tinv.quantity", "L1"),
      await read("tinv.unitPrice", "L1"),
      await read("tinv.taxCode", "L1"),
    ],
    ["AP", "YUANSHAN", "NOTEBOOK", "200", "10", fa2.taxCode.code],
  );
  return field;
}
test("FA-2 purchase filled from the command bar with no write until the test saves it (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "textbook-fa2-ai",
      language: "zh",
      theme: "red",
    },
    async (page, t) => {
      const commits = watchCommits(filename);
      onTestFinished(commits.close);
      await page.goto(`${address}/#/journals?company=${FA2}`);
      await visible(button(page, t("journal.new")));
      const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
      const before = state();
      await page.keyboard.press("Control+K");
      await visible(bar(page));
      const field = await expectFa2Candidate(page, t);
      for (const key of ["tinv.accountingDate", "tinv.documentDate", "tinv.taxDate"] as const)
        await field(key).fill("2026-01-05");
      assert.deepEqual(state(), before, "no write before Save");
      await button(page, t("tinv.preview")).click();
      await visible(page.getByRole("region", { name: t("tinv.previewTitle") }));
      await clickAndAwaitPost(button(page, t("tinv.confirm")), /^\/api\/v1\/trade\/invoices$/u);
      await visible(page.getByText(t("tinv.posted"), { exact: false }));
      const after = state();
      assert.ok(after.hash !== before.hash && after.commits !== before.commits, "Save writes");
    },
  );
  const report = await call("GET", `/api/v1/trade/reports/open-items?company=${FA2}&month=2026-01`);
  assert.deepEqual(
    report.items.map((item: { side: string; remainingGrossMinor: number }) => [
      item.side,
      item.remainingGrossMinor,
    ]),
    [["AP", 226000]],
  );
}, 60_000);

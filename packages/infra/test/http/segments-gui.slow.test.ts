// FAMA-06 (D862): the departmental P&L page in real Chrome over a real demo-AI server, on MA-3
// seeded through the public HTTP API. The table shows the textbook's before-allocation numbers; the
// AI reads the segment scope only. The allocation candidate is proposed and filled into a new
// journal with no write (all-table hash and PRAGMA data_version from an independent connection,
// since the served file's connections live in SqliteExecutor workers); saving and confirming it
// writes (positive control) and turns the P&L into the textbook's after-allocation numbers.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { ma3Allocation as sample } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { segmentsZh as zh } from "../../../web/src/management/segments-labels.ts";
import { filledText } from "../support/ai-command-gui.ts";
import {
  button,
  clickAndAwaitPost,
  type Phase,
  runCase,
  visible,
} from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { postMa3Steps, seedMa3Company } from "../support/ma3-segments.ts";
import {
  type Call,
  expectOneAiDraftedSince,
  httpCall,
  journalLabels,
  migrateFile,
} from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "MA3";
const phase: Phase = (name, started) => guiPhase("segments", name, started);
const log = diagnostics("segments");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const ai = interpretLabels.zh;
let address = "";
let call: Call;
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "segments.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
  await seedMa3Company(call, COMPANY);
  await postMa3Steps(call, COMPANY);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const rows = (table: Locator) => table.locator("tbody tr, tfoot tr").allTextContents();
/** AC8: the control takes keyboard focus and Enter triggers it. */
async function pressEnter(control: Locator) {
  await control.focus();
  await control.press("Enter");
}
/** Opens the page for the MA-3 month and waits for the fresh read this visit makes. */
const segmentsPage = async (page: Page) => {
  const fresh = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/ma/segments?") &&
      response.url().includes(`month=${sample.company.month}`),
  );
  await page.goto(`${address}/#/management/segments?company=${COMPANY}`);
  await page.getByLabel(zh["seg.month"], { exact: true }).selectOption(sample.company.month);
  await fresh;
  const table = page.getByRole("table", { name: /部门 \/ Department · 2026-01/u });
  await visible(table);
  return table;
};
/** The table rows once the fresh read has rendered. */
const expectRows = (table: Locator, expected: string[]) =>
  vi.waitFor(async () => assert.deepEqual(await rows(table), expected));

test("MA-3 by department, read by the AI, and its allocation filled into a journal (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "segments-ma3",
      language: "zh",
      theme: "red",
    },
    async (page, t) => {
      await expectRows(await segmentsPage(page), [
        "ADMIN · 行政部 / Administration0.0018,000.00−18,000.00",
        "DESIGN · 设计部 / Design20,000.007,000.0013,000.00",
        "SALES · 销售部 / Sales30,000.006,000.0024,000.00",
        "未分配0.001,000.00−1,000.00",
        "合计50,000.0032,000.0018,000.00",
      ]);
      await pressEnter(button(page, `✦ ${zh["seg.explain"]}`));
      const panel = page.getByRole("complementary", { name: ai.title, exact: true });
      await visible(panel.getByText(ai.scopes.segment.summary));
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        button(panel, `✦ ${ai.demoSend}`).click(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "segment", dimension: "DEPT" });
      await visible(panel.getByRole("article").getByText(/^演示解读/u));

      const commits = watchCommits(filename);
      onTestFinished(commits.close);
      await page.getByLabel(zh["seg.account"], { exact: true }).selectOption("5300");
      await page.getByLabel(zh["seg.source"], { exact: true }).selectOption("ADMIN");
      for (const { value, driver } of sample.allocation.targets)
        await page.getByLabel(zh["seg.driver"].replace("{value}", value)).fill(driver);
      const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
      const before = state();
      await button(page, zh["seg.propose"]).click();
      const candidate = page.getByRole("table", { name: /ADMIN · 2026-01/u });
      await visible(candidate);
      // The page sends targets in column (code) order, so DESIGN precedes SALES.
      assert.deepEqual(await candidate.locator("tbody tr").allTextContents(), [
        "5300DESIGN10,000.00",
        "5300SALES8,000.00",
        "5300ADMIN18,000.00",
      ]);
      await pressEnter(button(page, zh["seg.fill"]));
      await visible(page.getByText(filledText));
      assert.match(page.url(), new RegExp(`#/journals\\?company=${COMPANY}`, "u"));
      assert.deepEqual(state(), before, "no write before Save");

      const labels = await journalLabels(call, COMPANY);

      await button(page, t("journal.save")).click();
      await visible(page.getByRole("status").filter({ hasText: t("journal.saved") }));
      await button(page, t("journal.preview")).click();
      const dialog = page.getByRole("dialog", { name: t("journal.previewTitle") });
      await visible(dialog);
      await clickAndAwaitPost(
        button(dialog, t("journal.confirm")),
        /^\/api\/v1\/journals\/confirm$/,
      );
      await expectOneAiDraftedSince(call, COMPANY, labels);
      const after = state();
      assert.ok(after.hash !== before.hash && after.commits !== before.commits, "Save writes");
      await expectRows(await segmentsPage(page), [
        "ADMIN · 行政部 / Administration0.000.000.00",
        "DESIGN · 设计部 / Design20,000.0017,000.003,000.00",
        "SALES · 销售部 / Sales30,000.0014,000.0016,000.00",
        "未分配0.001,000.00−1,000.00",
        "合计50,000.0032,000.0018,000.00",
      ]);
    },
  );
}, 60_000);

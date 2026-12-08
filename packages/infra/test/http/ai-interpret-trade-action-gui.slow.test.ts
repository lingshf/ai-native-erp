// AI-24 §7 (D1079): the trade previews' ✦ in real Chrome over a real demo-AI server. A receipt's
// settlement preview and a credit's adjustment preview each open their panel by keyboard only, show
// the Demo AI badge and an answer with the preview's amount, and close on Escape with the focus back
// on the button. Neither preview nor interpretation writes (all-table hash and PRAGMA data_version
// from an independent connection, since the served file's connections live in SqliteExecutor
// workers). The credit case also checks that the open panel leaves no sideways scroll at 390 px.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { aiStatusLabels } from "../../../web/src/ai-panel/ai-status-labels.ts";
import { button, type Phase, runCase, type T, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { invoice, line, seedTradeTemplate } from "../support/trade-ledger.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { tabTo } from "../support/trade-gui/keyboard.ts";
import { httpSend } from "../support/trade-gui/seed.ts";

const phase: Phase = (name, started) => guiPhase("ai-interpret-trade-action", name, started);
const log = diagnostics("ai-interpret-trade-action");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const ai = interpretLabels.zh;
const DATE = "2026-02-10";
let address = "";
let filename = "";
let send: ReturnType<typeof httpSend>;
const posted = { settle: "", credit: "" };

/** Previews and confirms an AR CONSULT invoice to C1 over HTTP: 10 × 100.00 + 13% VAT. */
async function postInvoice(externalInvoice: string) {
  const command = invoice({
    ...{ side: "AR", party: "C1", externalInvoice },
    ...{ accountingDate: "2026-01-05", documentDate: "2026-01-05", taxDate: "2026-01-05" },
    lines: [line({ product: "CONSULT", quantity: "10", unitPrice: "100.00" })],
  });
  const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
  await send("POST", "/api/v1/trade/invoices", {
    ...{ command, fingerprint: preview.fingerprint },
    ...{ idempotencyKey: randomUUID(), confirmation: "POST" },
  });
  return command.documentId;
}

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "ai-interpret-trade-action.sqlite");
  await seedTradeTemplate(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  send = httpSend(address);
  posted.settle = await postInvoice("A24-SET-1");
  posted.credit = await postInvoice("A24-CRD-1");
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const panel = (page: Page) => page.getByRole("complementary", { name: ai.title, exact: true });

/** Runs `body` and asserts that nothing it does writes to the company file. */
async function withoutWrites(body: () => Promise<void>) {
  const commits = watchCommits(filename);
  onTestFinished(commits.close);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  const before = state();
  await body();
  assert.deepEqual(state(), before, "previewing and interpreting write nothing");
}

/** Tabs to ✦ `name`, opens it with Enter, tabs to the demo question, sends it with Enter and checks the answer. */
async function interpret(page: Page, name: string, kind: string, expected: string) {
  const opener = button(page, `✦ ${name}`);
  await tabTo(page, opener);
  await page.keyboard.press("Enter");
  await visible(panel(page).getByText(aiStatusLabels.zh.demo, { exact: true }).first());
  const demo = button(panel(page), `✦ ${ai.demoSend}`);
  await tabTo(page, demo);
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    page.keyboard.press("Enter"),
  ]);
  assert.equal(sent.postDataJSON().scope.kind, kind);
  const answer = panel(page).getByRole("article");
  await visible(answer.getByText(/^演示解读/u));
  await visible(answer.getByText(expected, { exact: false }));
  return opener;
}

async function close(page: Page, opener: ReturnType<typeof button>) {
  await page.keyboard.press("Escape");
  await panel(page).waitFor({ state: "detached" });
  assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
}

test("a receipt's settlement preview is interpreted by keyboard with no write", async () => {
  await runCase(zhRed("ai-interpret-trade-action-settle"), async (page, t: T) => {
    await withoutWrites(async () => {
      await page.goto(`${address}/#/trade-settlements?company=DEFAULT`);
      await page.locator("#tset-side").selectOption("AR");
      await page.locator("#tset-party").fill("C1");
      for (const field of ["accountingDate", "documentDate", "taxDate"])
        await page.locator(`#tset-${field}`).fill(DATE);
      await page.getByRole("checkbox", { name: `${t("tset.select")} A24-SET-1` }).check();
      await button(page, t("tinv.preview")).click();
      await visible(page.getByRole("region", { name: t("tset.result") }));
      const opener = await interpret(page, "解读这笔核销", "tradeSettlement", "1,130.00");
      await close(page, opener);
    });
  });
}, 60_000);

test("a credit's adjustment preview is interpreted by keyboard with no write, fitting 390 px", async () => {
  await runCase(zhRed("ai-interpret-trade-action-credit"), async (page, t: T) => {
    await withoutWrites(async () => {
      await page.goto(`${address}/#/trade-adjustments?company=DEFAULT`);
      await page.locator("#tadj-kind").selectOption("credit");
      await page.locator("#tadj-sourceId").selectOption(posted.credit);
      for (const field of ["accountingDate", "documentDate", "taxDate"])
        await page.locator(`#tadj-${field}`).fill(DATE);
      await page.getByLabel(t("tadj.sourceLine"), { exact: true }).fill("L1");
      await page.getByLabel(t("tinv.quantity"), { exact: true }).fill("2");
      await button(page, t("tinv.preview")).click();
      await visible(page.getByRole("region", { name: t("tadj.result") }));
      const opener = await interpret(page, "解读这项调整", "tradeAction", "226.00");
      await page.setViewportSize({ width: 390, height: 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      assert.equal(overflow, 0, "no sideways scroll at 390 px with the panel open");
      await close(page, opener);
    });
  });
}, 60_000);

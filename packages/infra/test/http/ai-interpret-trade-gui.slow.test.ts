// AI-06 AC5 (D864): the trade reports' "✦ AI 解读" in real Chrome over a real demo-AI server.
// Ageing, reconciliation and an open item's detail each send their scope and show a demo answer
// computed from the numbers sent; none of it writes (all-table hash and PRAGMA data_version from an
// independent connection, since the served file's connections live in SqliteExecutor workers).
// Posting an invoice right after is the positive control. Without a month the button is disabled.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { invoice, line, seedTradeTemplate } from "../support/trade-ledger.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { httpSend } from "../support/trade-gui/seed.ts";

const phase: Phase = (name, started) => guiPhase("ai-interpret-trade", name, started);
const log = diagnostics("ai-interpret-trade");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const ai = interpretLabels.zh;
const REPORTS = "/#/trade-reports?company=DEFAULT";
let address = "";
let filename = "";
let send: ReturnType<typeof httpSend>;
let x = "";

/** Previews and confirms an AR CONSULT invoice over HTTP (100.00 a unit, 13% VAT, C1 net 30). */
async function postInvoice(date: string, quantity: string) {
  const command = invoice({
    side: "AR",
    party: "C1",
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    lines: [line({ product: "CONSULT", quantity, unitPrice: "100.00" })],
  });
  const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
  await send("POST", "/api/v1/trade/invoices", {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  return command.documentId;
}

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "ai-interpret-trade.sqlite");
  await seedTradeTemplate(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  send = httpSend(address);
  x = await postInvoice("2026-01-05", "10");
  await postInvoice("2026-02-13", "20");
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const zhRed = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;
const panel = (page: Page) => page.getByRole("complementary", { name: ai.title, exact: true });

/** Opens `query`, interprets it with Enter on the button, and checks the scope and the answer. */
async function interpret(page: Page, query: string, scope: object, expected: readonly string[]) {
  await page.goto(`${address}${REPORTS}&month=2026-02&${query}`);
  const opener = button(page, "✦ AI 解读");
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
  for (const text of expected) await visible(answer.getByText(text, { exact: false }));
  await panel(page).getByLabel(ai.question).focus();
  await page.keyboard.press("Escape");
  await panel(page).waitFor({ state: "detached" });
  assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
}

test("ageing, reconciliation and an item interpreted with no write; posting then writes", async () => {
  await runCase(zhRed("ai-interpret-trade"), async (page) => {
    const commits = watchCommits(filename);
    onTestFinished(commits.close);
    const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
    const before = state();
    await interpret(page, "view=ageing", { kind: "ageing" }, ["1,130.00", "33.33%"]);
    await interpret(page, "view=reconciliation", { kind: "reconciliation" }, ["差异为 0"]);
    await interpret(page, `view=openItems&item=${x}`, { kind: "tradeItem", itemId: x }, [
      "逾期 24 天",
    ]);
    assert.deepEqual(state(), before, "interpreting writes nothing");
    await postInvoice("2026-02-20", "1");
    const after = state();
    assert.ok(after.hash !== before.hash && after.commits !== before.commits, "posting writes");
  });
}, 90_000);

test("without a month the button is disabled and says why", async () => {
  await runCase(zhRed("ai-interpret-trade-month"), async (page) => {
    await page.goto(`${address}${REPORTS}&view=ageing`);
    const opener = button(page, "✦ AI 解读");
    await visible(opener);
    assert.equal(await opener.isDisabled(), true);
    await visible(page.getByText("选择月份后可解读", { exact: true }));
  });
}, 60_000);

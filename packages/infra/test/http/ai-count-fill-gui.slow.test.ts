// AI-11 (D881) AC5/AC9: on the production server (executorAiReads over the Worker), a stocktake
// prompt in the Ctrl+K command bar shows the count card and fills a new, unsubmitted count draft on
// the counts page: the date is the intent month's last day, the counted quantity is the
// candidate's and the book is read for that date. The leave guard asks on a link and on the stock
// tab (which rewrites the address in place); a saved draft is replaced only after a confirm.
// Nothing is written until the user submits: the all-table hash and PRAGMA data_version on a
// separately held connection stay equal through the fill, then the user's submit changes both.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Dialog, Page } from "playwright";
import { inventoryText } from "../../../web/src/ui/inventory-labels.ts";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { bar, filledText, openBar, prompt, status, text } from "../support/ai-command-gui.ts";
import { button, type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import {
  invoiceOnDay,
  inventorySteps,
  seedInventoryTemplate,
  stockLine,
} from "../support/inventory-ledger.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("ai-count-fill", name, started);
const log = diagnostics("ai-count-fill");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
let filename = "";

/** The inventory template with BOLT and NUT received × 10 on 2026-06-01; nothing else moves. */
async function seedLedger() {
  await seedInventoryTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const { postFixed } = inventorySteps({ ledger: { filename, journals, service }, store });
    const lines = ["BOLT", "NUT"].map((product, index) =>
      stockLine(`L${index + 1}`, product, "10", "1.00"),
    );
    await postFixed(invoiceOnDay(1, "2026-06-01", lines));
  } finally {
    await store.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "ai-count.sqlite");
  await seedLedger();
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

function recordDialogs(page: Page) {
  const seen: string[] = [];
  page.on("dialog", (dialog: Dialog) => {
    seen.push(dialog.type());
    void dialog.dismiss();
  });
  return seen;
}

/** All-table hash plus data_version from a held, independent connection. */
function fileState() {
  const commits = watchCommits(filename);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  return { state, close: commits.close };
}

/** Types `request` for June 2026 and waits for the count card. */
async function askCount(page: Page, request: string) {
  await bar(page).getByLabel(text.month, { exact: true }).fill("2026-06");
  await prompt(page).fill(request);
  const [response] = await Promise.all([
    page.waitForResponse((r) => /\/api\/v1\/ai\/intent$/u.test(r.url())),
    button(bar(page), `✦ ${status.send}`).click(),
  ]);
  const card = bar(page).getByRole("region", { name: text.count, exact: true });
  await visible(card);
  return { card, candidate: (await response.json()) as { kind: string; status: string } };
}

test("demo: a stocktake fills an unsubmitted count dated at month end; no write until submit", async () => {
  const options = { launching: harness.launching, phase, log, name: "ai-count-fill" };
  await runCase({ ...options, language: "zh", theme: "red" }, async (page, t) => {
    const c = inventoryText("zh");
    const seen = recordDialogs(page);
    const file = fileState();
    try {
      await page.clock.setFixedTime(new Date("2026-06-30T12:00:00Z"));
      const before = file.state();
      await openBar(page, address, t);
      const { card, candidate } = await askCount(page, "盘点：BOLT 实盘 8 件");
      assert.deepEqual([candidate.status, candidate.kind], ["candidate", "count"]);
      const row = card.getByRole("row", { name: /BOLT/u });
      assert.match((await row.textContent()) ?? "", /10.*8.*-2.*盘亏/u);
      await button(card, text.fillCount).click();
      await bar(page).waitFor({ state: "detached" });
      await visible(page.getByText(filledText));
      assert.match(page.url(), /#\/inventory\?company=DEFAULT&view=counts/u);
      const counted = page.getByLabel(`${c("inv.count.counted")} BOLT`);
      assert.equal(await counted.inputValue(), "8");
      assert.equal(await page.locator("#count-date").inputValue(), "2026-06-30");

      // The in-app link asks the guard; dismissing stays on the filled, unsubmitted draft.
      await page
        .getByRole("link", { name: t("master.title") })
        .first()
        .click();
      assert.deepEqual(seen, ["confirm"]);
      await visible(page.getByText(filledText));

      // The stock tab rewrites the address in place (no link): it asks too once the book is read.
      await visible(page.getByText("-2", { exact: true }).first());
      await button(page, c("inv.tab.stock")).click();
      assert.deepEqual(seen, ["confirm", "confirm"]);
      assert.match(page.url(), /#\/inventory\?company=DEFAULT&view=counts/u);
      assert.equal(await counted.inputValue(), "8");
      assert.deepEqual(file.state(), before);

      // Positive control: the user submits the count; both witnesses move.
      await button(page, c("inv.count.submit")).click();
      await visible(page.getByText("SC-000001").first());
      const after = file.state();
      assert.ok(after.hash !== before.hash && after.commits !== before.commits, "Submit writes");
    } finally {
      file.close();
    }
  });
}, 90_000);

test("demo: a saved count draft is replaced only after a confirm; a cancel keeps it", async () => {
  const options = { launching: harness.launching, phase, log, name: "ai-count-keep" };
  await runCase({ ...options, language: "zh", theme: "red" }, async (page, t) => {
    const c = inventoryText("zh");
    const seen = recordDialogs(page);
    await page.clock.setFixedTime(new Date("2026-06-30T12:00:00Z"));
    await page.goto(`${address}/#/inventory?company=DEFAULT&view=counts`);
    await button(page, c("inv.count.new")).click();
    await page.locator("#count-note").fill("mine");
    await openBar(page, address, t);
    const { card } = await askCount(page, "盘点：BOLT 实盘 8 件");
    await button(card, text.fillCount).click();
    await bar(page).waitFor({ state: "detached" });
    await vi.waitFor(() => assert.deepEqual(seen, ["confirm"]), { timeout: 10_000 });
    await button(page, c("inv.count.new")).click();
    assert.equal(await page.locator("#count-note").inputValue(), "mine");
    assert.equal(await page.getByText(filledText).count(), 0);
  });
}, 90_000);

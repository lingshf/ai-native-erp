// FX-08c (D821 x2, FX-AC-19): the revaluation page by keyboard alone in real Chrome over a real
// ledger. A USD receivable posted on 07-02 at 0.90 and a 07-31 closing rate of 0.92; the page
// clock is 2026-07-31. Save the settings, preview and confirm the items run, then cancel it; Esc
// in the cancel dialog returns the focus to its [Cancel].
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Page } from "playwright";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { tradeReportSchema } from "@erp/core/contracts/trade-reporting";
import { fxRevaluationText } from "../../../web/src/ui/fx-revaluation-labels.ts";
import { tradeReportFxText } from "../../../web/src/ui/trade-report-fx-labels.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { type Phase, runCase } from "../support/business-events-gui.ts";
import { withRaw } from "../support/fx-amounts-fixture.ts";
import { cloneIds, cloneItem } from "../support/fx-item-clones.ts";
import { fxRevaluationSteps } from "../support/fx-revaluation-steps.ts";
import { policies, seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, choose } from "../support/trade-gui/keyboard.ts";
import { diagnostics, guiPhase, timed } from "../support/trade-gui-scenario.ts";

const phase: Phase = (name, started) => guiPhase("fx-revaluation", name, started);
const log = diagnostics("fx-revaluation");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

/** `clones` more copies of the receivable (FX-13b) under settings version 1, when given. */
async function seedLedger(filename: string, clones = 0) {
  await seedFxSettlementTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const steps = fxRevaluationSteps({ ledger: { filename, journals, service }, store });
    if (clones > 0) {
      await steps.saveSettings(1, "2026-07-01");
      await steps.departments(["D000"]);
    }
    const source = await steps.receivable("2026-07-02", "0.9");
    if (clones > 0)
      await withRaw(filename, (db) =>
        cloneItem(
          db,
          source,
          cloneIds(clones, () => "D000"),
        ),
      );
    await steps.closing("2026-07-31", "0.92");
  } finally {
    await store.close();
  }
}

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "fx-revaluation.sqlite");
  await seedLedger(filename);
  phase("database", started);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
}, 60_000);
afterAll(async () => {
  await timed(log, "afterAll:closeAll", () => closeAll(undefined, servers));
});

const t = fxRevaluationText("zh");
const focused = (page: Page, selector: string) =>
  expect
    .poll(() =>
      page.evaluate((target) => document.activeElement?.matches(target) ?? false, selector),
    )
    .toBe(true);
const history = (page: Page) => page.getByRole("table", { name: t("fx.history") });
const caseOf = (name: string) =>
  ({ launching: harness.launching, phase, log, name, language: "zh", theme: "red" }) as const;

// FX-13a (D828 x2): before any revaluation the USD receivable's EUR balance is its booked 1,000.00
// at 0.90, read from the server's response and shown in the ageing page's accounting column.
test("x2 (FX-13a): the ageing page shows the USD item's accounting balance (zh/red)", async () => {
  await runCase(caseOf("fx-ageing-accounting"), async (page) => {
    await page.clock.setFixedTime(new Date("2026-07-31T12:00:00Z"));
    const reply = page.waitForResponse((r) => r.url().includes("/trade/reports/open-items?"));
    await page.goto(`${address}/#/trade-reports`);
    const report = tradeReportSchema.parse(await (await reply).json());
    const amounts = report.items.map((item) => [item.currency, item.remainingAccGrossMinor]);
    expect(amounts).toEqual([["USD", 90_000]]);
    expect(report.accountingTotal).toEqual({ currency: "EUR", grossMinor: 90_000 });
    const accounting = tradeReportFxText("zh")("trpt.fx.accounting", "EUR");
    await page.getByRole("columnheader", { name: accounting, exact: true }).waitFor();
    await expect.poll(() => page.locator("tbody tr").first().textContent()).toContain("900.00");
  });
}, 60_000);

test("x2: settings, preview, confirm and cancel by keyboard only (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "fx-revaluation-keyboard",
      language: "zh",
      theme: "red",
    },
    async (page) => {
      await page.clock.setFixedTime(new Date("2026-07-31T12:00:00Z"));
      await page.goto(`${address}/#/fx-revaluations`);
      for (const [field, code] of Object.entries(policies[1]))
        await choose(page, page.locator(`#fxr-settings-${field}`), code);
      await activate(page, page.getByRole("button", { name: t("fx.save"), exact: true }));
      const settings = page.locator("section[aria-labelledby='fxr-settings']");
      await expect
        .poll(() => settings.textContent())
        .toContain(t("fx.settings.current", { revision: 1, effectiveFrom: "2026-07-31" }));

      await activate(page, page.getByRole("button", { name: t("fx.preview"), exact: true }));
      const preview = page.getByRole("table", { name: t("fx.preview"), exact: true });
      await expect.poll(() => preview.locator("tbody tr").count()).toBe(1);
      await activate(page, page.getByRole("button", { name: t("fx.confirm"), exact: true }));
      await expect.poll(() => history(page).locator("tbody tr").count()).toBe(1);
      const [before] = t("fx.confirmed", { runId: "\n" }).split("\n");
      await expect
        .poll(() =>
          page.evaluate(() => {
            const at = document.activeElement;
            return `${at?.getAttribute("role")}:${at?.textContent}`;
          }),
        )
        .toMatch(`status:${before}`);

      const cancel = history(page).getByRole("button", { name: t("fx.cancel"), exact: true });
      const trigger = `#${await cancel.getAttribute("id")}`;
      await activate(page, cancel);
      const dialog = page.getByRole("dialog");
      await focused(page, "#fxr-cancel-accountingDate");
      await page.keyboard.press("Escape");
      await expect.poll(() => dialog.count()).toBe(0);
      await focused(page, trigger);

      await activate(page, cancel);
      await activate(page, dialog.getByRole("button", { name: t("fx.preview"), exact: true }));
      await activate(page, dialog.getByRole("button", { name: t("fx.cancel.confirm") }));
      await expect.poll(() => dialog.count()).toBe(0);
      await expect.poll(() => history(page).locator("tbody tr").count()).toBe(2);
      await expect
        .poll(() => page.evaluate(() => document.activeElement?.getAttribute("role")))
        .toBe("status");
      await expect
        .poll(() => history(page).locator("tbody tr").nth(1).textContent())
        .toContain(t("fx.status.cancelled"));
    },
  );
}, 60_000);

// FX-13b (D828 x2, x3): 150 receivables preview as two pages; [Next page] is reached by Tab and
// pressed by Enter, the focus lands on the page's title, and the confirmed run lists its 150
// objects and the gain they posted, 150 × 20.00.
test("x2 (FX-13b): preview page 2, confirm, history totals by keyboard only (zh/red)", async () => {
  const filename = join(harness.directory, "fx-revaluation-pages.sqlite");
  await seedLedger(filename, 149);
  const pages = await (await serveFile(harness.webRoot, servers, filename)).listen();
  await runCase(caseOf("fx-revaluation-pages"), async (page) => {
    await page.clock.setFixedTime(new Date("2026-07-31T12:00:00Z"));
    await page.goto(`${pages}/#/fx-revaluations?scope=items&date=2026-07-31`);
    await activate(page, page.getByRole("button", { name: t("fx.preview"), exact: true }));
    const preview = page.getByRole("table", { name: t("fx.preview"), exact: true });
    await expect.poll(() => preview.locator("tbody tr").count()).toBe(100);
    await activate(page, page.getByRole("button", { name: t("fx.preview.next"), exact: true }));
    await expect.poll(() => preview.locator("tbody tr").count()).toBe(50);
    await focused(page, "#fxr-preview-page");
    await expect
      .poll(() => page.locator("#fxr-preview-page").textContent())
      .toBe(t("fx.preview.range", { first: 101, last: 150, objectCount: 150 }));
    await activate(page, page.getByRole("button", { name: t("fx.confirm"), exact: true }));
    await expect.poll(() => history(page).locator("tbody tr").count()).toBe(1);
    const cells = history(page).locator("tbody tr td");
    await expect.poll(() => cells.nth(4).textContent()).toBe("150");
    await expect.poll(() => cells.nth(5).textContent()).toContain("3,000.00");
  });
}, 90_000);

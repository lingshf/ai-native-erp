// FX-13b R3 capture (D446 evidence; not product or CI code). Real Chrome over real ledgers built by
// the FX-08c slow test's steps: 150 USD receivables posted on 07-02 at 0.90 and a 07-31 closing
// rate of 0.92. Per combination (zh/red 1440, en/green 1440, zh/red 390) on a fresh ledger:
//   preview-page2 — [Next page] pressed by keyboard, focus on the page title (x3);
//   history-totals — the confirmed run and its cancel with object count and net gain/loss (x1).
// Usage (cwd = repo root): npx vitest run --config design/tasks/FX-13b-evidence/vitest.config.ts
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Page } from "playwright";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { fxRevaluationText } from "../../../packages/web/src/ui/fx-revaluation-labels.ts";
import { journalTools } from "../../../packages/infra/src/storage/journals.ts";
import { createMasterDataStore } from "../../../packages/infra/src/storage/master-data.ts";
import { type Phase, runCase } from "../../../packages/infra/test/support/business-events-gui.ts";
import { withRaw } from "../../../packages/infra/test/support/fx-amounts-fixture.ts";
import { cloneIds, cloneItem } from "../../../packages/infra/test/support/fx-item-clones.ts";
import { fxRevaluationSteps } from "../../../packages/infra/test/support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "../../../packages/infra/test/support/fx-settlement-steps.ts";
import {
  type Server,
  closeAll,
  guiHarness,
  serveFile,
} from "../../../packages/infra/test/support/trade-gui/harness.ts";
import { activate } from "../../../packages/infra/test/support/trade-gui/keyboard.ts";
import { guiPhase } from "../../../packages/infra/test/support/trade-gui-scenario.ts";

const out = join(process.cwd(), "design", "ui", "screenshots", "FX-13b", "after");
const phase: Phase = (name, started) => guiPhase("fx13b-capture", name, started);
const harness = guiHarness(phase, undefined);
const servers: Server[] = [];
const COMBOS = [
  { language: "zh", theme: "red", width: 1440 },
  { language: "en", theme: "green", width: 1440 },
  { language: "zh", theme: "red", width: 390 },
] as const;

/** 150 receivables under settings version 1 and the 07-31 closing rate. */
async function seedLedger(filename: string) {
  await seedFxSettlementTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const steps = fxRevaluationSteps({ ledger: { filename, journals, service }, store });
    await steps.saveSettings(1, "2026-07-01");
    await steps.departments(["D000"]);
    const source = await steps.receivable("2026-07-02", "0.9");
    await withRaw(filename, (db) =>
      cloneItem(
        db,
        source,
        cloneIds(149, () => "D000"),
      ),
    );
    await steps.closing("2026-07-31", "0.92");
  } finally {
    await store.close();
  }
}

beforeAll(() => mkdir(out, { recursive: true }));
afterAll(() => closeAll(undefined, servers));

const shot = (page: Page, name: string, tag: string) =>
  page.screenshot({ path: join(out, `${name}-${tag}.png`) });

/** Preview, then [Next page] by keyboard; the focus lands on the page's title. */
async function previewPageTwo(page: Page, t: ReturnType<typeof fxRevaluationText>) {
  await activate(page, page.getByRole("button", { name: t("fx.preview"), exact: true }));
  const preview = page.getByRole("table", { name: t("fx.preview"), exact: true });
  await expect.poll(() => preview.locator("tbody tr").count()).toBe(100);
  await activate(page, page.getByRole("button", { name: t("fx.preview.next"), exact: true }));
  await expect.poll(() => preview.locator("tbody tr").count()).toBe(50);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("fxr-preview-page");
}

/** Confirms the run, then cancels it, leaving both rows in the history. */
async function confirmAndCancel(page: Page, t: ReturnType<typeof fxRevaluationText>) {
  await page.getByRole("button", { name: t("fx.confirm"), exact: true }).click();
  const history = page.getByRole("table", { name: t("fx.history") });
  await expect.poll(() => history.locator("tbody tr").count()).toBe(1);
  await history.getByRole("button", { name: t("fx.cancel"), exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: t("fx.preview"), exact: true }).click();
  await dialog.getByRole("button", { name: t("fx.cancel.confirm") }).click();
  await expect.poll(() => history.locator("tbody tr").count()).toBe(2);
  await expect.poll(() => history.locator("tbody tr td").nth(4).textContent()).toBe("150");
  // On narrow screens the table scrolls sideways; show the new object-count and total columns.
  await history.locator("th").nth(4).evaluate((cell) => cell.scrollIntoView({ block: "center", inline: "center" }));
}

for (const { language, theme, width } of COMBOS) {
  const tag = `${language}-${theme}-${width}`;
  test(`FX-13b capture ${tag}`, async () => {
    const filename = join(harness.directory, `fx13b-${tag}.sqlite`);
    await seedLedger(filename);
    const address = await (await serveFile(harness.webRoot, servers, filename)).listen();
    const t = fxRevaluationText(language);
    await runCase({ launching: harness.launching, phase, log: undefined, name: tag, language, theme }, async (page) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.clock.setFixedTime(new Date("2026-07-31T12:00:00Z"));
      await page.goto(`${address}/#/fx-revaluations?scope=items&date=2026-07-31`);
      await previewPageTwo(page, t);
      await shot(page, "preview-page2", tag);
      await confirmAndCancel(page, t);
      await shot(page, "history-totals", tag);
    });
  }, 180_000);
}

// TAX-04 AC 3 (TAX-AC-18): the tax settlement page by keyboard alone in real Chrome. Save the
// settings, preview and confirm September 2026, pay it, then cancel the payment; Esc in the
// cancel dialog returns the focus to its trigger. The ledger holds fictional TRADE tax journals.
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Page } from "playwright";
import { taxText } from "../../../web/src/ui/tax-labels.ts";
import { type Phase, runCase } from "../support/business-events-gui.ts";
import { seedTaxTemplate, taxSettlementApp } from "../support/tax-settlement-app.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, choose, type } from "../support/trade-gui/keyboard.ts";
import { diagnostics, guiPhase, timed } from "../support/trade-gui-scenario.ts";

const phase: Phase = (name, started) => guiPhase("tax-settlement", name, started);
const log = diagnostics("tax-settlement");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "tax-settlement.sqlite");
  await seedTaxTemplate(filename);
  const ledger = taxSettlementApp(filename);
  try {
    await ledger.sale("2026-09-10", 2000);
    await ledger.purchase("2026-09-12", 700);
  } finally {
    await ledger.close();
  }
  phase("database", started);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
}, 60_000);
afterAll(async () => {
  await timed(log, "afterAll:closeAll", () => closeAll(undefined, servers));
});

const t = taxText("zh");
const focused = (page: Page, selector: string) =>
  expect
    .poll(() =>
      page.evaluate((target) => document.activeElement?.matches(target) ?? false, selector),
    )
    .toBe(true);
const history = (page: Page) => page.getByRole("table", { name: t("tax.history") });
const cancelTrigger = "section[aria-labelledby='tax-history-title'] tbody button";

test("AC 3: settings, preview, confirm, pay and cancel by keyboard only (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "tax-settlement-keyboard",
      language: "zh",
      theme: "red",
    },
    async (page) => {
      await page.goto(`${address}/#/tax-settlements?period=2026-09`);
      await choose(page, page.locator("#tax-settlementAccount"), "2170");
      await choose(page, page.locator("#tax-paymentAccount"), "1000");
      await activate(page, page.getByRole("button", { name: t("tax.settings.save") }));

      await activate(page, page.getByRole("button", { name: t("tax.preview"), exact: true }));
      const groups = page.getByRole("table", { name: t("tax.preview.groups") });
      await expect.poll(() => groups.locator("tbody tr").count()).toBeGreaterThan(0);
      await activate(page, page.getByRole("button", { name: t("tax.confirm") }));
      await expect.poll(() => history(page).locator("tbody tr").count()).toBe(1);

      await type(page, page.locator("#tax-payment-amount"), "13.00");
      await activate(page, page.getByRole("button", { name: t("tax.pay") }));
      await expect.poll(() => history(page).locator("tbody tr").count()).toBe(2);
      expect(await history(page).locator("tbody tr").first().textContent()).toContain(
        t("tax.kind.payment"),
      );

      await activate(page, page.locator(cancelTrigger));
      const dialog = page.getByRole("dialog");
      await focused(page, "dialog button.btn-secondary");
      await page.keyboard.press("Escape");
      await expect.poll(() => dialog.count()).toBe(0);
      await focused(page, cancelTrigger);

      await activate(page, page.locator(cancelTrigger));
      await activate(page, dialog.getByRole("button", { name: t("tax.cancel.confirm") }));
      await expect.poll(() => history(page).locator("tbody tr").count()).toBe(3);
      expect(await history(page).locator("tbody tr").first().textContent()).toContain(
        t("tax.kind.cancel"),
      );
      const rows = history(page).locator("tbody tr");
      const cancelId = (await rows.first().locator("td").nth(6).textContent()) ?? "";
      expect(await rows.nth(1).textContent()).toContain(
        t("tax.status.cancelled", { event: cancelId }),
      );
    },
  );
}, 60_000);

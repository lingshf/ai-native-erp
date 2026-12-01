// FX-03 AC 7 (FX-AC-19): the rate page by keyboard alone in real Chrome; add a currency, record a
// rate and its correction, then deactivate the currency. Esc returns the focus to [Deactivate].
import { afterAll, beforeAll, expect, test } from "vitest";
import type { Page } from "playwright";
import { fxText } from "../../../web/src/ui/fx-labels.ts";
import { type Phase, runCase } from "../support/business-events-gui.ts";
import {
  type Server,
  closeAll,
  guiHarness,
  provisionServer,
} from "../support/trade-gui/harness.ts";
import { activate, type } from "../support/trade-gui/keyboard.ts";
import { diagnostics, guiPhase, timed } from "../support/trade-gui-scenario.ts";

const phase: Phase = (name, started) => guiPhase("fx-rates", name, started);
const log = diagnostics("fx-rates");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";
beforeAll(async () => {
  address = await provisionServer(harness, servers, phase, "fx-rates", "");
}, 60_000);
afterAll(async () => {
  await timed(log, "afterAll:closeAll", () => closeAll(undefined, servers));
});

const t = fxText("zh");
const focused = (page: Page, selector: string) =>
  expect
    .poll(() =>
      page.evaluate((target) => document.activeElement?.matches(target) ?? false, selector),
    )
    .toBe(true);
const versions = (page: Page) =>
  page.getByRole("table", { name: t("fx.rates") }).locator("tbody tr");

async function saveRate(page: Page, rate: string, version: number) {
  await type(page, page.locator("#fx-rate"), rate);
  await activate(page, page.getByRole("button", { name: t("fx.save") }));
  await expect.poll(() => versions(page).count()).toBe(version);
}

test("AC 7: add, rate, correct and deactivate by keyboard only (zh/red)", async () => {
  await runCase(
    {
      launching: harness.launching,
      phase,
      log,
      name: "fx-rates-keyboard",
      language: "zh",
      theme: "red",
    },
    async (page) => {
      await page.goto(`${address}/#/fx-rates`);
      const form = page.getByRole("form", { name: t("fx.addCurrency") });
      await type(page, form.locator("#fx-code"), "USD");
      await activate(page, form.getByRole("button", { name: t("fx.addCurrency") }));
      await expect.poll(() => page.locator("#fx-currency").inputValue()).toBe("USD");

      await saveRate(page, "0.91234567", 1);
      await saveRate(page, "0.91", 2);
      expect(await versions(page).first().textContent()).toContain(t("fx.corrected", { n: 2 }));
      expect(await versions(page).last().textContent()).toContain(t("fx.current"));

      const off = page.locator("#fx-off-USD");
      await activate(page, off);
      const dialog = page.getByRole("dialog");
      await focused(page, "dialog button.btn-secondary");
      await page.keyboard.press("Escape");
      await expect.poll(() => dialog.count()).toBe(0);
      await focused(page, "#fx-off-USD");

      await activate(page, off);
      await activate(page, dialog.getByRole("button", { name: t("fx.deactivate") }));
      const usd = page.locator("tbody tr").filter({ hasText: "USD" }).first();
      await expect.poll(() => usd.textContent()).toContain(t("fx.inactive"));
    },
  );
}, 60_000);

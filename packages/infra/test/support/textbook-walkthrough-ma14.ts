// FAMA-27 (D1017) MA-14, the transfer-pricing step of the management-accounting walk (en, green,
// mouse): "Open MA-14" in the companies list fills the sample, the range shows the lowest price
// 38.00, the company's 120,000.00, the cost-plus row 52.50 and the goal-incongruence note, and ✦ quotes 38.00 and 52.50
// without covering the table (PANEL-01). At 390 px the page does not overflow and the
// seven-column table scrolls inside its own frame with the method column held in view.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma14TransferPricing } from "@erp/core/textbook";
import { transferPricingEn as en } from "../../../web/src/management/transfer-pricing-labels-en.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { interpretByMouse, interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

const { range, costPlus } = ma14TransferPricing.expected;
const table = (page: Page) => page.getByRole("table", { name: en["transfer.table"], exact: true });

/** The lowest price, the cost-plus price and the goal-incongruence note below the table. */
async function expectFigures(page: Page) {
  const figures = table(page);
  await visible(figures);
  const lowest = en["transfer.minimum"].replace("{price}", range.minimumPrice);
  await visible(page.locator(".transfer-range").getByText(lowest, { exact: true }));
  await visible(page.locator(".transfer-range").getByText("120,000.00"));
  const row = figures.getByRole("row").filter({ hasText: en["transfer.method.costPlus"] });
  await visible(row.getByText(costPlus.price, { exact: true }));
  await visible(page.locator(".transfer-conflict").getByText(`⚠ ${en["transfer.conflict"]}`));
}

/** Opens MA-14 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa14(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-14`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/transfer-pricing"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".transfer-figures");
  const opener = button(page, `✦ ${en["transfer.explain"]}`);
  const quotes = [range.minimumPrice, costPlus.price];
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  await expectClear(table(page), interpretPanel(page, "en"), "MA-14 figures");
  await expectNoOverflow(page, "MA-14");
}

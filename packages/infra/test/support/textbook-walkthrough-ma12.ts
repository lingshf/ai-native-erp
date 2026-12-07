// FAMA-24 (D993) MA-12, the product mix step of the management-accounting walk (en, green, mouse):
// "Open MA-12" in the companies list fills the sample, the plan reads C 500, A 240, B 0 in ranked
// order, the profit block shows the contribution 22,000.00, and ✦ quotes 22000.00 without covering
// either table's numbers (PANEL-01). At 390 px the page does not overflow and the ranking table
// scrolls inside its own frame with the product column held in view. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma12ProductMix } from "@erp/core/textbook";
import { productMixEn as en } from "../../../web/src/management/product-mix-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import {
  interpretByMouse,
  interpretPanel,
  money,
  type WriteGuard,
} from "./textbook-walkthrough.ts";

const { totals } = ma12ProductMix.expected;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });

/** The plan in ranked order with each product's units, and the contribution and profit. */
async function expectFigures(page: Page) {
  const plan = table(page, en["productMix.planTable"]);
  await visible(plan);
  const units = await plan
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => `${row.children[0]?.textContent} ${row.children[1]?.textContent}`),
    );
  assert.deepEqual(units, ["C 插线板 500", "A 台灯 240", "B 风扇 0"], "ranked plan");
  const profit = page.getByRole("region", { name: en["productMix.profit"], exact: true });
  for (const value of [totals.contribution, totals.profit])
    await visible(profit.getByText(money(value), { exact: true }));
}

/** Opens MA-12 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa12(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-12`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/product-mix"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".product-mix-ranking");
  const quotes = [totals.contribution];
  const opener = button(page, `✦ ${en["productMix.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  // PANEL-01 acceptance 1: with ✦ open the numbers of both tables end left of the panel.
  const panel = interpretPanel(page, "en");
  for (const name of [en["productMix.rankingTable"], en["productMix.planTable"]])
    await expectClear(table(page, name), panel, `MA-12 ${name}`);
  await expectNoOverflow(page, "MA-12");
}

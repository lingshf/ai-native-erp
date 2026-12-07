// FAMA-21 (D959) MA-10, the make-or-buy step of the management-accounting walk (en, green, mouse):
// "Open MA-10" in the companies list fills the sample, the page shows the relevant costs, "Buy" with
// the difference −20,500.00 and the maximum price 79.86, and ✦ quotes the opportunity cost 30000.00
// without covering either table's numbers (PANEL-01). At 390 px the page does not overflow and the
// relevant cost table scrolls inside its own frame with the item column held in view. Nothing is
// written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma10MakeOrBuy } from "@erp/core/textbook";
import { makeOrBuyEn as en } from "../../../web/src/management/make-or-buy-labels.ts";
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

const { make, buy, difference, maximumPurchasePrice, fullCost } = ma10MakeOrBuy.expected;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });

/** Both relevant costs, the decision in words with the difference and maximum price, the full cost. */
async function expectFigures(page: Page) {
  const relevant = table(page, en["makeOrBuy.relevantTable"]);
  for (const value of [make.relevantCost, buy.purchaseCost])
    await visible(relevant.getByRole("cell", { name: money(value), exact: true }).first());
  const decision = page.getByRole("status").filter({ hasText: en["makeOrBuy.decision.buy"] });
  await visible(decision.getByText(money(difference), { exact: false }));
  await visible(decision.getByText(money(maximumPurchasePrice), { exact: false }));
  const full = table(page, en["makeOrBuy.fullTable"]);
  await visible(full.getByRole("cell", { name: money(fullCost.unitCost), exact: true }));
}

/** Opens MA-10 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa10(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-10`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/make-or-buy"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".make-or-buy-frame");
  const quotes = [make.opportunityCost];
  const opener = button(page, `✦ ${en["makeOrBuy.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  // PANEL-01 acceptance 1: with ✦ open the numbers of both tables end left of the panel.
  const panel = interpretPanel(page, "en");
  for (const name of [en["makeOrBuy.relevantTable"], en["makeOrBuy.fullTable"]])
    await expectClear(table(page, name), panel, `MA-10 ${name}`);
  await expectNoOverflow(page, "MA-10");
}

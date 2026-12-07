// FAMA-19 (D945, D946) MA-9, the special order step of the management-accounting walk (en, green,
// mouse): "Open MA-9" in the companies list fills the sample, the page shows the incremental profit
// −3,000.00 and "Reject", the minimum price 221.43 and both profits, and ✦ quotes the opportunity
// cost 72000.00 without covering either table's numbers (PANEL-01). At 390 px the page does not
// overflow and the profit comparison scrolls inside its own frame with the item column held in
// view. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma9SpecialOrder } from "@erp/core/textbook";
import { specialOrderEn as en } from "../../../web/src/management/special-order-labels.ts";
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

const { incremental, minimumPrice, profit } = ma9SpecialOrder.expected;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
/** The incremental profit and the decision in words, the minimum price and both profits. */
async function expectFigures(page: Page) {
  const shown = table(page, en["specialOrder.incrementalTable"]);
  await visible(shown.getByRole("cell", { name: money(incremental.profit), exact: true }));
  const decision = page.getByRole("status").filter({ hasText: en["specialOrder.decision.reject"] });
  await visible(decision.getByText(money(minimumPrice), { exact: false }));
  const compared = table(page, en["specialOrder.profitTable"]);
  for (const value of [profit.withoutOrder, profit.withOrder])
    await visible(compared.getByRole("cell", { name: money(value), exact: true }));
}

/** Opens MA-9 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa9(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-9`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/special-order"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".special-order-frame");
  const quotes = [incremental.opportunityCost];
  const opener = button(page, `✦ ${en["specialOrder.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  // PANEL-01 acceptance 1: with ✦ open the numbers of both tables end left of the panel.
  const panel = interpretPanel(page, "en");
  for (const name of [en["specialOrder.incrementalTable"], en["specialOrder.profitTable"]])
    await expectClear(table(page, name), panel, `MA-9 ${name}`);
  await expectNoOverflow(page, "MA-9");
}

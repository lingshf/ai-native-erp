// FAMA-23 (D980) MA-11, the keep-or-drop step of the management-accounting walk (en, green, mouse):
// "Open MA-11" in the companies list fills the sample, the page shows the product's segment margin
// and operating profit, "Keep" with the change −50,562.50 and the company profit either way, and ✦
// quotes the segment margin 50562.50 without covering either table's numbers (PANEL-01). At 390 px
// the page does not overflow and the product table scrolls inside its own frame with the item column
// held in view. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma11KeepOrDrop } from "@erp/core/textbook";
import { keepOrDropEn as en } from "../../../web/src/management/keep-or-drop-labels.ts";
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

const { product, change, companyProfit } = ma11KeepOrDrop.expected;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });

/** The segment margin and operating profit, the decision in words with the change, both profits. */
async function expectFigures(page: Page) {
  const productTable = table(page, en["keepOrDrop.productTable"]);
  for (const value of [product.segmentMargin, product.operatingProfit])
    await visible(productTable.getByRole("cell", { name: money(value), exact: true }));
  const decision = page.getByRole("status").filter({ hasText: en["keepOrDrop.decision.keep"] });
  await visible(decision.getByText(money(change), { exact: false }));
  const company = table(page, en["keepOrDrop.companyTable"]);
  for (const value of [companyProfit.keep, companyProfit.drop])
    await visible(company.getByRole("cell", { name: money(value), exact: true }));
}

/** Opens MA-11 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa11(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-11`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/keep-or-drop"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".keep-or-drop-frame");
  const quotes = [product.segmentMargin];
  const opener = button(page, `✦ ${en["keepOrDrop.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  // PANEL-01 acceptance 1: with ✦ open the numbers of both tables end left of the panel.
  const panel = interpretPanel(page, "en");
  for (const name of [en["keepOrDrop.productTable"], en["keepOrDrop.companyTable"]])
    await expectClear(table(page, name), panel, `MA-11 ${name}`);
  await expectNoOverflow(page, "MA-11");
}

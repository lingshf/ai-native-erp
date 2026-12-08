// FAMA-29 (D1031) MA-15, the job-costing step of the management-accounting walk (en, green,
// mouse): "Open MA-15" in the companies list fills the sample, the page shows the rate 30.0000,
// the applied overhead 61,500.00, the 2,000.00 under-applied and the adjusted cost of goods sold
// 102,000.00, and ✦ quotes 30.0000 and 102000.00 without covering the cost sheets: their frame
// ends at the panel and, scrolled to the far right, every number cell is clear of it (PANEL-01).
// At 390 px the page does not overflow, and the nine-column cost sheets and the jobs table each
// scroll inside their own frame with the job column held in view.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma15JobCosting } from "@erp/core/textbook";
import { jobCostingEn as en } from "../../../web/src/management/job-costing-labels-en.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { interpretByMouse, interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

const { predeterminedRate, adjustedCostOfGoodsSold } = ma15JobCosting.expected;
const sheets = (page: Page) =>
  page.getByRole("table", { name: en["jobCosting.costTable"], exact: true });

/** The rate line, the applied total in the totals row and the under-applied difference. */
async function expectFigures(page: Page) {
  const figures = sheets(page);
  await visible(figures);
  const rate = en["jobCosting.rate"].replace("{rate}", predeterminedRate);
  await visible(page.locator(".job-costing-rate").getByText(rate, { exact: true }));
  const totals = figures.getByRole("row").filter({ hasText: en["jobCosting.totals"] });
  await visible(totals.getByText("61,500.00", { exact: true }));
  await visible(page.locator(".job-costing-effect").getByText(en["jobCosting.effect.under"]));
  const difference = page.locator(".job-costing-effect + p");
  await visible(difference.getByText(/2,000\.00.*102,000\.00/u));
}

/** Opens MA-15 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa15(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-15`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/job-costing"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".job-costing-figures");
  await expectNarrowSticky(page, ".job-costing-inputs .grid-wrap");
  const opener = button(page, `✦ ${en["jobCosting.explain"]}`);
  const quotes = [predeterminedRate, adjustedCostOfGoodsSold];
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  const frame = page.locator(".job-costing-figures");
  await expectFrameClear(frame, interpretPanel(page, "en"), { name: "MA-15 cost sheets" });
  await expectNoOverflow(page, "MA-15");
}

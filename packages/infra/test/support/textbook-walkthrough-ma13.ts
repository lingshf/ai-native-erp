// FAMA-26 (D1007) MA-13, the investment-centre step of the management-accounting walk (en, green,
// mouse): "Open MA-13" in the companies list fills the sample, the table shows ROI after accepting
// 19.54% and residual income after 59,000.00, the decisions carry the goal-incongruence line, and ✦
// quotes 19.54 without covering the table's numbers (PANEL-01). At 390 px the page does not overflow
// and the four-column table scrolls inside its own frame with the item column held in view.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma13InvestmentCenter } from "@erp/core/textbook";
import { investmentCenterEn as en } from "../../../web/src/management/investment-center-labels-en.ts";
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

const { after } = ma13InvestmentCenter.expected;
const table = (page: Page) => page.getByRole("table", { name: en["center.table"], exact: true });

/** The after-accepting ROI and residual income, and the goal-incongruence line below the table. */
async function expectFigures(page: Page) {
  const figures = table(page);
  await visible(figures);
  const row = (name: string) => figures.getByRole("row").filter({ hasText: name });
  await visible(row(en["center.row.roi"]).getByText(`${after?.roi}%`, { exact: true }));
  const residual = row(en["center.row.residualIncome"]);
  await visible(residual.getByText(money(after?.residualIncome ?? ""), { exact: true }));
  await visible(page.locator(".investment-conflict").getByText(`⚠ ${en["center.conflict"]}`));
}

/** Opens MA-13 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa13(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-13`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/investment-center"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectNarrowSticky(page, ".investment-figures");
  const opener = button(page, `✦ ${en["center.explain"]}`);
  const quotes = [after?.roi ?? ""];
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  await expectClear(table(page), interpretPanel(page, "en"), "MA-13 figures");
  await expectNoOverflow(page, "MA-13");
}

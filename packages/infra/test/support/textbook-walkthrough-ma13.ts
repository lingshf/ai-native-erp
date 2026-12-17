// FAMA-26 (D1007) MA-13, the investment-centre step of the management-accounting walk (en, green,
// mouse): "Open MA-13" in the companies list fills the sample, the table shows ROI after accepting
// 19.54% and residual income after 59,000.00, the decisions carry the goal-incongruence line, and ✦
// quotes 19.54 without covering the table's numbers (PANEL-01). At 390 px the page does not overflow
// and the four-column table scrolls inside its own frame with the item column held in view.
// S73 ④b (i1): at 1440 × 900 and 1440 × 1000, in English and Chinese, with the sample loaded and
// Tab on ✦, the results table's first row sits below the app bar and inside the viewport.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma13InvestmentCenter } from "@erp/core/textbook";
import { investmentCenterZh as zh } from "../../../web/src/management/investment-center-labels.ts";
import { investmentCenterEn as en } from "../../../web/src/management/investment-center-labels-en.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import { expectInViewport } from "./textbook-walkthrough-fa36-view.ts";
import { tabTo } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import {
  interpretByMouse,
  interpretPanel,
  money,
  type WriteGuard,
} from "./textbook-walkthrough.ts";

const { after } = ma13InvestmentCenter.expected;
const WIDTH = 1440;
const HEIGHTS = [900, 1000] as const;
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

/** i1 at one height: the sample loaded, then Tab from the top to ✦ leaves the first row in view. */
async function expectFirstRowOnTab(page: Page, language: Language, height: number) {
  await page.setViewportSize({ width: WIDTH, height });
  const t = { zh, en }[language];
  await page.getByRole("button", { name: t["center.sample"], exact: true }).click();
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    scrollTo(0, 0);
  });
  await tabTo(page, button(page, `✦ ${t["center.explain"]}`));
  const firstRow = page.locator(".investment-table tbody tr").first();
  await expectInViewport(firstRow, `MA-13 ${language} ${WIDTH}×${height} first row`);
}

/** S73 ④b (i1) in both languages at both heights; English and the viewport are restored. */
async function expectFirstRowInView(page: Page) {
  const viewport = page.viewportSize();
  const language = page.locator("#workspace-language");
  try {
    for (const code of ["en", "zh"] as const) {
      await language.selectOption(code);
      for (const height of HEIGHTS) await expectFirstRowOnTab(page, code, height);
    }
  } finally {
    await language.selectOption("en");
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Opens MA-13 from the sample list at `list`, checks the figures and 390 px, then the ✦ answer. */
export async function walkMa13(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-13`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/investment-center"));
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  await expectFirstRowInView(page);
  await expectNarrowSticky(page, ".investment-figures");
  const opener = button(page, `✦ ${en["center.explain"]}`);
  const quotes = [after?.roi ?? ""];
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  await expectClear(table(page), interpretPanel(page, "en"), "MA-13 figures");
  await expectNoOverflow(page, "MA-13");
}

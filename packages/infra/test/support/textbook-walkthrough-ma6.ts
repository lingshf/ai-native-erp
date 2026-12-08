// FAMA-13 (D904): the MA-6 step of textbook-walkthrough-ma-gui.slow.test.ts. The sample opens from
// the companies page's list, prefilled from the deep link; the measures and the yearly table show
// the hand-calculated figures and the ✦ answer quotes them. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma6CapitalBudgeting, ma6Figures } from "@erp/core/textbook";
import { capitalBudgetingEn as en } from "../../../web/src/management/capital-budgeting-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { figure, interpretByMouse, money, type WriteGuard } from "./textbook-walkthrough.ts";

const figures = ma6Figures(ma6CapitalBudgeting);
const { inputs } = ma6CapitalBudgeting;

async function expectPrefilled(page: Page) {
  const field = (label: string) => page.getByLabel(label, { exact: true });
  assert.equal(
    await field(en["capitalBudgeting.initialInvestment"]).inputValue(),
    inputs.initialInvestment,
  );
  assert.equal(await field(en["capitalBudgeting.discountRate"]).inputValue(), inputs.discountRate);
  for (const [index, cashFlow] of inputs.cashFlows.entries()) {
    const label = en["capitalBudgeting.cashFlowOf"].replace("{year}", String(index + 1));
    assert.equal(await field(label).inputValue(), cashFlow, `year ${index + 1} prefilled`);
  }
}

async function expectFigures(page: Page) {
  const measure = (key: string) =>
    page
      .locator("dt", { hasText: en[`capitalBudgeting.${key}` as keyof typeof en] })
      .locator("+ dd");
  assert.equal(await measure("npv").textContent(), money(figure(figures, "npv")));
  assert.equal(await measure("irr").textContent(), `${figure(figures, "irr")}%`);
  assert.equal(
    await measure("profitabilityIndex").textContent(),
    figure(figures, "profitabilityIndex"),
  );
  const table = page.getByRole("table", { name: en["capitalBudgeting.yearlyTable"] });
  const last = ma6CapitalBudgeting.expected.years.at(-1);
  assert.ok(last, "MA-6 has years");
  const row = table.getByRole("row", { name: /^Year 5/u });
  await visible(row.getByText(money(last.cumulativePresentValue), { exact: true }));
}

/** Opens MA-6 from the sample list at `list`, checks the page, then the ✦ answer. */
export async function walkMa6(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-6`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/capital-budgeting"));
  await visible(page.getByText(en["capitalBudgeting.noJournal"]));
  await expectPrefilled(page);
  await expectFigures(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  const quotes = [
    money(figure(figures, "npv")),
    figure(figures, "profitabilityIndex"),
    `${figure(figures, "payback")} years`,
  ];
  const opener = button(page, `✦ ${en["capitalBudgeting.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

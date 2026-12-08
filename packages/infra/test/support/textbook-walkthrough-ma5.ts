// FAMA-12 (D903, D905): the MA-5 step of textbook-walkthrough-ma-gui.slow.test.ts. The sample opens
// from the companies page's list, prefilled from the deep link; both tables show the hand-calculated
// figures and the ✦ answer quotes them. Nothing is calculated on the server and nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { flexibleBudgetInputKeys } from "@erp/core/contracts/flexible-budget";
import { ma5Figures, ma5FlexibleBudget } from "@erp/core/textbook";
import { flexibleBudgetEn as en } from "../../../web/src/management/flexible-budget-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { figure, interpretByMouse, money, type WriteGuard } from "./textbook-walkthrough.ts";

const figures = ma5Figures(ma5FlexibleBudget);
const amount = (key: string) => money(figure(figures, key));

async function expectPrefilled(page: Page) {
  for (const key of flexibleBudgetInputKeys) {
    const input = page.getByLabel(en[`flexibleBudget.${key}`], { exact: true });
    assert.equal(await input.inputValue(), ma5FlexibleBudget.inputs[key], `${key} prefilled`);
  }
}

async function expectTables(page: Page) {
  const budget = page.getByRole("table", { name: en["flexibleBudget.budgetTable"] });
  const profit = budget.getByRole("row", { name: /^Operating profit/u });
  const profitCells = ["actualProfit", "staticProfit", "flexibleBudgetVariance"];
  for (const key of [...profitCells, "salesVolumeVariance"])
    await visible(profit.getByText(amount(key), { exact: false }).first());
  const overhead = page.getByRole("table", { name: en["flexibleBudget.overheadTable"] });
  for (const kind of ["variableSpending", "variableEfficiency", "fixedSpending", "fixedVolume"]) {
    const row = overhead.getByRole("row", {
      name: en[`flexibleBudget.kind.${kind}` as keyof typeof en],
    });
    await visible(row.getByText(amount(kind), { exact: false }));
  }
  await visible(overhead.getByText(amount("overheadVariance"), { exact: false }).first());
}

/** Opens MA-5 from the sample list at `list`, checks the page, then the ✦ answer. */
export async function walkMa5(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-5`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/flexible-budget"));
  await visible(page.getByText(en["flexibleBudget.noJournal"]));
  await expectPrefilled(page);
  await expectTables(page);
  assert.ok(!new URL(page.url()).hash.includes("sample="), "the sample leaves the address");
  const quotes = [
    "flexibleBudgetVariance",
    "salesVolumeVariance",
    "overheadVariance",
    "fixedVolume",
  ];
  const opener = button(page, `✦ ${en["flexibleBudget.explain"]}`);
  await interpretByMouse(page, writes, opener, {
    language: "en",
    quotes: quotes.map(amount),
    teaching: true,
  });
}

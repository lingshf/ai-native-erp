// FAMA-28 (D1025) FA-11, the income tax step of the financial-accounting walk (zh, red, keyboard
// only): "打开 FA-11" in the companies list fills the sample, the page shows the taxable income
// 1,020,000.00, the current tax 255,000.00, the income tax expense 252,500.00 and the journal
// preview, and ✦ quotes the expense without covering any table's numbers (PANEL-01). At 390 px the
// page does not overflow and the differences table scrolls inside its own frame with the item
// column held in view. Nothing is written.
import type { Page } from "playwright";
import { fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { deferredTaxZh as zh } from "../../../web/src/income-tax/deferred-tax-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa11;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const differences = ".deferred-tax-differences";
const tables = [
  zh["deferredTax.taxableTable"],
  zh["deferredTax.expenseTable"],
  zh["deferredTax.journalTable"],
];

/** The taxable income, the current tax and the expense, then every journal line's amount. */
async function expectFigures(page: Page) {
  const figures = [
    [zh["deferredTax.taxableTable"], expected.taxableIncome],
    [zh["deferredTax.expenseTable"], expected.currentTax],
    [zh["deferredTax.expenseTable"], expected.incomeTaxExpense],
  ] as const;
  for (const [name, value] of figures)
    await visible(table(page, name).getByText(money(value), { exact: true }).first());
  const journal = table(page, zh["deferredTax.journalTable"]);
  for (const { account, debit, credit } of expected.journal) {
    const row = journal.getByRole("row", { name: zh[`deferredTax.account.${account}`] });
    await visible(row.getByText(money(debit === "0.00" ? credit : debit), { exact: true }));
  }
}

/** FA-11 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa11(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-11", `#/deferred-tax?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the differences table scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-11",
    [expected.incomeTaxExpense],
    `✦ ${zh["deferredTax.explain"]}`,
    async (panel) => {
      const frame = page.locator(differences);
      await expectFrameClear(frame, panel, { name: `FA-11 ${zh["deferredTax.differencesTable"]}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      for (const name of tables) await expectClear(table(page, name), panel, `FA-11 ${name}`);
      await expectNoOverflow(page, "FA-11");
    },
  );
  await expectNarrowSticky(page, differences);
}

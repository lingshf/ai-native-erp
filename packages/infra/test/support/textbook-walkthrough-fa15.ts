// FAMA-33 (D1055 AC7) FA-15, the debt-investment step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-15" in the companies list fills the sample, the page shows the initial
// amount 1,000,000.00, the effective rate 9.9953 %, the total interest income 545,000.00 and the
// five-row schedule, and ✦ quotes the initial amount without covering any table's numbers
// (PANEL-01). At 390 px the page does not overflow, the schedule scrolls inside its own frame with
// the period column held in view, and the journal is wider than its own frame and scrolls inside
// it. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa15DebtInvestment as fa15 } from "@erp/core/textbook";
import { debtInvestmentZh as zh } from "../../../web/src/financial-instruments/debt-investment-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowFramed, expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa15;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const schedule = ".debt-investment-schedule";
const journal = 'section[aria-labelledby="debt-investment-journal"] .grid-wrap';

/** The initial amount, the effective rate, the total interest income, then the five rows. */
async function expectFigures(page: Page) {
  const summaries = page.locator(".debt-investment-summary");
  for (const value of [money(expected.initialAmount), money(expected.totalInterestIncome)])
    await visible(summaries.getByText(value, { exact: true }).first());
  await visible(summaries.getByText(`${expected.effectiveRatePercent} %`, { exact: true }));
  const rows = table(page, zh["debtInvestment.scheduleTable"]).locator("tbody tr");
  assert.equal(await rows.count(), expected.scheduleRows);
  assert.equal(expected.scheduleRows, 5);
}

/** FA-15 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa15(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-15", `#/debt-investment?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the schedule scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-15",
    [expected.initialAmount],
    `✦ ${zh["debtInvestment.explain"]}`,
    async (panel) => {
      const frame = page.locator(schedule);
      await expectFrameClear(frame, panel, { name: `FA-15 ${zh["debtInvestment.scheduleTable"]}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const name = zh["debtInvestment.journalTable"];
      await expectClear(table(page, name), panel, `FA-15 ${name}`);
      await expectNoOverflow(page, "FA-15");
    },
  );
  await expectNarrowSticky(page, schedule);
  await expectNarrowFramed(page, journal, "journal", { scrolls: true });
}

// FAMA-36 (D1070 AC7) FA-18, the three-stage expected credit loss step of the financial-accounting
// walk (zh, red, keyboard only): "打开 FA-18" in the companies list fills the sample, the page shows
// period 4's interest income 93,511.09 on the amortised cost, the closing loss allowance 230,000.00
// and the four-row schedule, and ✦ quotes the basis 935,548.91 and the unwinding 19,990.65 without
// covering any table's numbers (PANEL-01). At 390 px the page does not overflow, the schedule
// scrolls inside its own frame with the period column held in view, and the journal scrolls inside
// its own frame. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa18ExpectedCreditLoss as fa18 } from "@erp/core/textbook";
import { expectedCreditLossZh as zh } from "../../../web/src/financial-instruments/expected-credit-loss-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowFramed, expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa18;
const lastRow = expected.rows[3];
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const schedule = ".expected-credit-loss-schedule";
const journal = 'section[aria-labelledby="expected-credit-loss-journal"] .grid-wrap';

/** Period 4's interest income on amortised cost, the closing allowance, then the four rows. */
async function expectFigures(page: Page) {
  const scheduleTable = table(page, zh["expectedCreditLoss.scheduleTable"]);
  const rows = scheduleTable.locator("tbody tr");
  assert.equal(await rows.count(), expected.assessmentRows);
  assert.equal(expected.assessmentRows, 4);
  const fourth = rows.nth(3);
  await visible(fourth.getByText(zh["expectedCreditLoss.basis.amortisedCost"], { exact: true }));
  await visible(fourth.getByText(money(lastRow.interestIncome), { exact: true }));
  const totals = page.getByRole("region", { name: zh["expectedCreditLoss.totals"], exact: true });
  await visible(totals.getByText(money(expected.closingLossAllowance), { exact: true }).first());
}

/** FA-18 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa18(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-18", `#/expected-credit-loss?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the schedule scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-18",
    [lastRow.interestBasisAmount, lastRow.allowanceUnwinding],
    `✦ ${zh["expectedCreditLoss.explain"]}`,
    async (panel) => {
      const frame = page.locator(schedule);
      const name = zh["expectedCreditLoss.scheduleTable"];
      await expectFrameClear(frame, panel, { name: `FA-18 ${name}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const journalName = zh["expectedCreditLoss.journalTable"];
      await expectClear(table(page, journalName), panel, `FA-18 ${journalName}`);
      await expectNoOverflow(page, "FA-18");
    },
  );
  await expectNarrowSticky(page, schedule);
  await expectNarrowFramed(page, journal, "journal", { scrolls: true });
}

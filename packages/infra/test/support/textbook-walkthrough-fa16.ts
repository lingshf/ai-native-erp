// FAMA-34 (D1059 AC7) FA-16, the FVOCI debt step of the financial-accounting walk (zh, red, keyboard
// only): "打开 FA-16" in the companies list fills the sample, the page shows the total interest
// income 312,548.91, the total gain 14,451.09 and the three-row schedule, and ✦ quotes the total
// gain without covering any table's numbers (PANEL-01). At 390 px the page does not overflow, the
// schedule scrolls inside its own frame with the period column held in view, and the journal scrolls
// inside its own frame. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa16FvociDebt as fa16 } from "@erp/core/textbook";
import { fvociDebtZh as zh } from "../../../web/src/financial-instruments/fvoci-debt-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowFramed, expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa16;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const schedule = ".fvoci-debt-schedule";
const journal = 'section[aria-labelledby="fvoci-debt-journal"] .grid-wrap';

/** The total interest income, the total gain, then the three rows. */
async function expectFigures(page: Page) {
  const summaries = page.locator(".fvoci-debt-summary");
  for (const value of [expected.totalInterestIncome, expected.disposal.totalGain])
    await visible(summaries.getByText(money(value), { exact: true }).first());
  const rows = table(page, zh["fvociDebt.scheduleTable"]).locator("tbody tr");
  assert.equal(await rows.count(), expected.scheduleRows);
  assert.equal(expected.scheduleRows, 3);
}

/** FA-16 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa16(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-16", `#/fvoci-debt?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the schedule scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-16",
    [expected.disposal.totalGain],
    `✦ ${zh["fvociDebt.explain"]}`,
    async (panel) => {
      const frame = page.locator(schedule);
      await expectFrameClear(frame, panel, { name: `FA-16 ${zh["fvociDebt.scheduleTable"]}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const name = zh["fvociDebt.journalTable"];
      await expectClear(table(page, name), panel, `FA-16 ${name}`);
      await expectNoOverflow(page, "FA-16");
    },
  );
  await expectNarrowSticky(page, schedule);
  await expectNarrowFramed(page, journal, "journal", { scrolls: true });
}

// FAMA-32 (D1047 AC7) FA-14, the lease-liability step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-14" in the companies list fills the sample, the page shows the lease
// liability 432,947.67, the right-of-use asset 442,947.67, the total interest 67,052.33 and the
// five-row schedule, and ✦ quotes the lease liability without covering any table's numbers
// (PANEL-01). At 390 px the page does not overflow, the schedule scrolls inside its own frame with
// the period column held in view, and the journal stays inside its own frame. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa14LeaseLiability as fa14 } from "@erp/core/textbook";
import { leaseLiabilityZh as zh } from "../../../web/src/lease/lease-liability-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa14;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const schedule = ".lease-liability-schedule";
const journal = 'section[aria-labelledby="lease-liability-journal"] .grid-wrap';

/** The liability, the right-of-use asset, the total interest, then the schedule's five rows. */
async function expectFigures(page: Page) {
  const summaries = page.locator(".lease-liability-summary");
  for (const value of [expected.leaseLiability, expected.rightOfUseAsset, expected.totalInterest])
    await visible(summaries.getByText(money(value), { exact: true }).first());
  const rows = table(page, zh["leaseLiability.scheduleTable"]).locator("tbody tr");
  assert.equal(await rows.count(), expected.schedule.length);
  assert.equal(expected.schedule.length, 5);
}

/** At 390 px the journal frame scrolls sideways itself instead of widening the page. */
async function expectJournalFramed(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const overflow = await page
      .locator(journal)
      .evaluate((element) => getComputedStyle(element).overflowX);
    assert.ok(
      ["auto", "scroll"].includes(overflow),
      `the journal scrolls in its frame: ${overflow}`,
    );
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(width <= 390, `the page fits 390 px: ${width}`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** FA-14 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa14(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-14", `#/lease-liability?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the schedule scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-14",
    [expected.leaseLiability],
    `✦ ${zh["leaseLiability.explain"]}`,
    async (panel) => {
      const frame = page.locator(schedule);
      await expectFrameClear(frame, panel, { name: `FA-14 ${zh["leaseLiability.scheduleTable"]}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const name = zh["leaseLiability.journalTable"];
      await expectClear(table(page, name), panel, `FA-14 ${name}`);
      await expectNoOverflow(page, "FA-14");
    },
  );
  await expectNarrowSticky(page, schedule);
  await expectJournalFramed(page);
}

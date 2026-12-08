// FAMA-37 (D1077 AC7) FA-19, the convertible bond step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-19" in the companies list fills the sample, the page shows the amortised
// cost at conversion 91,830.26 and the capital reserve 94,818.69 with the two-row schedule, and ✦
// quotes the equity component 12,988.43 and the reserve 94,818.69 without covering any table's
// numbers (PANEL-01). At 390 px the page does not overflow, the schedule scrolls inside its own
// frame with the period column held in view, and the journal scrolls inside its own frame. Nothing
// is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa19BondPayable as fa19 } from "@erp/core/textbook";
import { bondPayableZh as zh } from "../../../web/src/financial-instruments/bond-payable-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowFramed, expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa19;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const schedule = ".bond-payable-schedule";
const journal = 'section[aria-labelledby="bond-payable-journal"] .grid-wrap';

/** The schedule's two rows, then the conversion block's amortised cost and capital reserve. */
async function expectFigures(page: Page) {
  const rows = table(page, zh["bondPayable.scheduleTable"]).locator("tbody tr");
  assert.equal(await rows.count(), expected.scheduleRows);
  assert.equal(expected.scheduleRows, 2);
  const name = zh["bondPayable.section.conversion"];
  const conversion = page.getByRole("region", { name, exact: true });
  await visible(conversion.getByText(money(expected.carryingAtConversion), { exact: true }));
  await visible(conversion.getByText(money(expected.capitalReserve), { exact: true }));
}

/** FA-19 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa19(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-19", `#/bond-payable?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the schedule scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-19",
    [expected.equityComponent, expected.capitalReserve],
    `✦ ${zh["bondPayable.explain"]}`,
    async (panel) => {
      const frame = page.locator(schedule);
      const name = zh["bondPayable.scheduleTable"];
      await expectFrameClear(frame, panel, { name: `FA-19 ${name}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const journalName = zh["bondPayable.journalTable"];
      await expectClear(table(page, journalName), panel, `FA-19 ${journalName}`);
      await expectNoOverflow(page, "FA-19");
    },
  );
  await expectNarrowSticky(page, schedule);
  await expectNarrowFramed(page, journal, "journal", { scrolls: true });
}

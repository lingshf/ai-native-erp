// FAMA-35 (D1068 AC7) FA-17, the FVTPL vs FVOCI equity step of the financial-accounting walk (zh,
// red, keyboard only): "打开 FA-17" in the companies list fills the sample, the page shows the FVTPL
// profit or loss 70,000.00, the FVOCI retained earnings 58,000.00 and the two-row schedule, and ✦
// quotes the retained earnings and the OCI transferred without covering any table's numbers
// (PANEL-01). At 390 px the page does not overflow, the two columns stack, the schedule scrolls
// inside its own frame with the period column held in view, and the journal sits in its own frame.
// Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa17FairValueInvestment as fa17 } from "@erp/core/textbook";
import { fairValueInvestmentZh as zh } from "../../../web/src/financial-instruments/fair-value-investment-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowFramed, expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa17;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const schedule = ".fair-value-investment-schedule";
const journal = 'section[aria-labelledby="fair-value-investment-journal"] .grid-wrap >> nth=0';
const column = (page: Page, title: "fvtplTitle" | "fvociTitle") =>
  page.getByRole("region", { name: zh[`fairValueInvestment.${title}`], exact: true });

/** The FVTPL profit or loss, the FVOCI retained earnings, then the two rows. */
async function expectFigures(page: Page) {
  const fvtpl = column(page, "fvtplTitle");
  await visible(fvtpl.getByText(money(expected.fvtpl.profitOrLoss), { exact: true }).first());
  const fvoci = column(page, "fvociTitle");
  await visible(fvoci.getByText(money(expected.fvoci.retainedEarnings), { exact: true }).first());
  const rows = table(page, zh["fairValueInvestment.scheduleTable"]).locator("tbody tr");
  assert.equal(await rows.count(), expected.fairValueRows);
  assert.equal(expected.fairValueRows, 2);
}

/** At 390 px the FVOCI column starts below the FVTPL column instead of beside it. */
async function expectNarrowStacked(page: Page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const fvtpl = await column(page, "fvtplTitle").boundingBox();
    const fvoci = await column(page, "fvociTitle").boundingBox();
    assert.ok(fvtpl && fvoci, "both columns are laid out");
    assert.ok(fvoci.y >= fvtpl.y + fvtpl.height, "the two columns stack at 390 px");
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** FA-17 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa17(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-17", `#/fair-value-investment?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the schedule scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-17",
    [expected.fvoci.retainedEarnings, expected.fvoci.ociTransferred],
    `✦ ${zh["fairValueInvestment.explain"]}`,
    async (panel) => {
      const frame = page.locator(schedule);
      const name = zh["fairValueInvestment.scheduleTable"];
      await expectFrameClear(frame, panel, { name: `FA-17 ${name}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      for (const caption of ["fvtplJournal", "fvociJournal"] as const) {
        const journalName = zh[`fairValueInvestment.${caption}`];
        const journalFrame = table(page, journalName).locator("xpath=..");
        await expectFrameClear(journalFrame, panel, { name: `FA-17 ${journalName}` });
      }
      await expectClear(column(page, "fvociTitle"), panel, "FA-17 FVOCI column");
      await expectNoOverflow(page, "FA-17");
    },
  );
  await expectNarrowStacked(page);
  await expectNarrowSticky(page, schedule);
  await expectNarrowFramed(page, journal, "journal");
}

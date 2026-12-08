// FAMA-30 (D1042 AC7) FA-12, the equity-method step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-12" in the companies list fills the sample, the page shows the share
// 3,600,000.00, the ending carrying amount 4,110,000.00, the profit impact 1,200,000.00 and the
// journal preview, and ✦ quotes the ending carrying amount without covering any table's numbers
// (PANEL-01). At 390 px the page does not overflow and the roll-forward scrolls inside its own
// frame with the step column held in view. Nothing is written.
import type { Page } from "playwright";
import { fa12EquityMethod as fa12 } from "@erp/core/textbook";
import { equityMethodZh as zh } from "../../../web/src/long-term-investment/equity-method-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa12;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const roll = ".equity-method-roll";
const tables = [zh["equityMethod.componentsTable"], zh["equityMethod.journalTable"]];

/** The share and the profit impact, the ending carrying amount, then every entry's amount. */
async function expectFigures(page: Page) {
  const summaries = page.locator(".equity-method-summary");
  for (const value of [expected.shareOfFairValue, expected.profitImpact])
    await visible(summaries.getByText(money(value), { exact: true }).first());
  const ending = table(page, zh["equityMethod.rollTable"]).getByRole("row", {
    name: zh["equityMethod.roll.ending"],
  });
  await visible(ending.getByText(money(expected.endingCarrying), { exact: true }));
  const journal = table(page, zh["equityMethod.journalTable"]);
  for (const { step, amount } of expected.entries) {
    const row = journal.getByRole("row", { name: zh[`equityMethod.step.${step}`] });
    await visible(row.getByText(money(amount), { exact: true }));
  }
}

/** FA-12 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa12(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-12", `#/equity-method?company=${host}`);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the roll-forward scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-12",
    [expected.endingCarrying],
    `✦ ${zh["equityMethod.explain"]}`,
    async (panel) => {
      const frame = page.locator(roll);
      await expectFrameClear(frame, panel, { name: `FA-12 ${zh["equityMethod.rollTable"]}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      for (const name of tables) await expectClear(table(page, name), panel, `FA-12 ${name}`);
      await expectNoOverflow(page, "FA-12");
    },
  );
  await expectNarrowSticky(page, roll);
}

// FAMA-31 (D1046 AC7) FA-13, the consolidation-worksheet step of the financial-accounting walk (zh,
// red, keyboard only): "打开 FA-13" in the companies list fills the sample, the page shows the
// goodwill 1,000,000.00, the ending non-controlling interest 2,200,000.00, the consolidated net
// income 4,380,000.00 and the six worksheet entries, and ✦ quotes 4380000.00 without covering any
// table's numbers (PANEL-01). At 390 px the page does not overflow and the entries scroll inside
// their own frame with the account column held in view. Nothing is written.
import type { Page } from "playwright";
import { fa13ConsolidationElimination as fa13 } from "@erp/core/textbook";
import { consolidationZh as zh } from "../../../web/src/consolidation/consolidation-labels.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa13;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const journalFrame = ".consolidation-journal";

/** Goodwill, the ending NCI and the consolidated net income, then every line of the six entries. */
async function expectFigures(page: Page) {
  const summaries = page.locator(".consolidation-summary");
  for (const value of [expected.goodwill, expected.nciEnding, expected.consolidatedNetIncome])
    await visible(summaries.getByText(money(value), { exact: true }).first());
  const journal = table(page, zh["consolidation.journalTable"]);
  for (const { step, lines } of expected.entries) {
    const entry = journal.getByRole("rowgroup", { name: zh[`consolidation.step.${step}`] });
    for (const { side, account, amount } of lines) {
      const row = entry.getByRole("row", {
        name: `${zh[`consolidation.side.${side}`]} ${zh[`consolidation.account.${account}`]}`,
      });
      await visible(row.getByText(money(amount), { exact: true }));
    }
  }
}

/** FA-13 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa13(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(
    page,
    { address, host },
    "FA-13",
    `#/consolidation-elimination?company=${host}`,
  );
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the entries scroll in their frame, so they are judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-13",
    [expected.consolidatedNetIncome],
    `✦ ${zh["consolidation.explain"]}`,
    async (panel) => {
      const frame = page.locator(journalFrame);
      await expectFrameClear(frame, panel, { name: `FA-13 ${zh["consolidation.journalTable"]}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const methods = zh["consolidation.methodsTable"];
      await expectClear(table(page, methods), panel, `FA-13 ${methods}`);
      await expectNoOverflow(page, "FA-13");
    },
  );
  await expectNarrowSticky(page, journalFrame);
}

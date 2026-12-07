// FAMA-25 (D994) FA-10, the profit-appropriation step of the financial-accounting walk (zh, red,
// keyboard only): "打开 FA-10" in the companies list fills the sample, the steps table shows the
// base 130,000.00 after making good the 20,000.00 loss, the two reserves and the ending balance
// 50,500.00, and ✦ quotes the base and the ending balance without covering either table's numbers
// (PANEL-01). At 390 px the page does not overflow and the entries table scrolls inside its own
// frame with the entry column held in view. Nothing is written.
import type { Page } from "playwright";
import { fa10ProfitAppropriation as fa10 } from "@erp/core/textbook";
import { profitAppropriationZh as zh } from "../../../web/src/equity/profit-appropriation-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa10;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });

/** Each step's amount in the steps table, in the order of D994. */
async function expectFigures(page: Page) {
  const steps = table(page, zh["appropriation.stepsTable"]);
  for (const value of [
    expected.lossRecovered,
    expected.appropriationBase,
    expected.statutoryReserve,
    expected.discretionaryReserve,
    expected.endingRetained,
  ])
    await visible(steps.getByText(money(value), { exact: true }).first());
}

/** FA-10 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa10(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-10", `#/profit-appropriation?company=${host}`);
  await expectFigures(page);
  const quotes = [expected.appropriationBase, expected.endingRetained];
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of both tables end left of the panel.
  await interpretStatements(
    page,
    guard,
    "FA-10",
    quotes,
    `✦ ${zh["appropriation.explain"]}`,
    async (panel) => {
      for (const name of [zh["appropriation.stepsTable"], zh["appropriation.entriesTable"]])
        await expectClear(table(page, name), panel, `FA-10 ${name}`);
      await expectNoOverflow(page, "FA-10");
    },
  );
  await expectNarrowSticky(page, ".appropriation-entries");
}

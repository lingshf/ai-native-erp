// FAMA-14 (D922 ⑩) FA-5, the last stop of the financial-accounting walk (zh, red, keyboard only):
// "打开 FA-5" in the companies list lands on the ledger reports' ratios view, which shows the
// hand-calculated ratios and DuPont product, keeps every number column on screen at 390 px, and
// ✦ AI 解读 quotes the current ratio, return on equity and the three DuPont factors.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expect } from "vitest";
import { fa5RatioAnalysis as fa5 } from "@erp/core/textbook";
import { companyZh } from "../../../web/src/ui/company-labels.ts";
import { ledgerZh } from "../../../web/src/ui/ledger-labels.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import type { WriteGuard } from "./textbook-walkthrough.ts";

const ratioTables = ["偿债能力", "盈利能力", "营运能力", "杜邦分析"];

/** At 390 px every cell of the ratio tables ends inside the viewport, with no horizontal scroll. */
async function expectNarrow(page: Page) {
  await page.setViewportSize({ width: 390, height: 1100 });
  try {
    for (const name of ratioTables) {
      const table = page.getByRole("table", { name, exact: true });
      const overflow = await table.evaluate((element) => {
        const right = Math.max(
          ...[...element.querySelectorAll("th, td")].map(
            (cell) => cell.getBoundingClientRect().right,
          ),
        );
        const wrap = element.parentElement as HTMLElement;
        return { right, viewport: window.innerWidth, scroll: wrap.scrollWidth - wrap.clientWidth };
      });
      assert.ok(overflow.right <= overflow.viewport, `${name}: cells end inside 390 px`);
      assert.equal(overflow.scroll, 0, `${name}: no horizontal scroll`);
    }
  } finally {
    await page.setViewportSize({ width: 1440, height: 1100 });
  }
}

const selectedIndex = (select: Locator) =>
  select.evaluate((element) => (element as HTMLSelectElement).selectedIndex);

/**
 * Arrow keys on `select` until it shows `value`. Each choice re-renders the filter bar and drops
 * the focus, so the select is reached by Tab again before every key.
 */
async function chooseByArrows(page: Page, select: Locator, value: string) {
  for (let step = 0; step < 40; step++) {
    const current = await selectedIndex(select);
    const target = await select.evaluate(
      (element, value) =>
        [...(element as HTMLSelectElement).options].findIndex((option) => option.value === value),
      value,
    );
    assert.ok(target >= 0, `option ${value}`);
    if (current === target) return;
    await tabTo(page, select);
    await page.keyboard.press(current < target ? "ArrowDown" : "ArrowUp");
    // The select is controlled by the URL, so the choice shows once the route has followed it.
    await expect.poll(() => selectedIndex(select)).not.toBe(current);
  }
  throw new Error(`arrow keys never reached ${value}`);
}

/** FA-5 from the list of `host`, FA-2's company, in `month`: the ratios, 390 px, then ✦. */
export async function walkFa5(
  page: Page,
  guard: WriteGuard,
  { address, host, month }: { address: string; host: string; month: string },
) {
  await page.goto(`${address}/#/companies?company=${host}`);
  await activate(
    page,
    page.getByRole("link", { name: `${companyZh["co.open"]} FA-5`, exact: true }),
  );
  await page.waitForURL((url) => url.hash.startsWith("#/ledger-reports?"));
  const view = page.locator("#ledger-view");
  assert.equal(await view.inputValue(), "ratios", "FA-5 opens on the ratios view");
  // The student can also reach 比率分析 from the view list with the arrow keys alone.
  // FA-5 lands on 比率分析; Home leaves it so the arrow keys choose it again.
  await tabTo(page, view);
  await page.keyboard.press("Home");
  await expect
    .poll(() => view.inputValue(), { message: "Home leaves the ratios view" })
    .not.toBe("ratios");
  await chooseByArrows(page, view, "ratios");
  assert.equal(await view.inputValue(), "ratios", "比率分析 chosen by keyboard");
  // The page opens on the latest month; FA-2 continues into February, so January is chosen.
  const period = page.getByLabel(ledgerZh["ledger.period"], { exact: true });
  await chooseByArrows(page, period, month);
  assert.equal(await period.inputValue(), month, "month chosen by keyboard");
  for (const { display } of Object.values(fa5.expected.ratios))
    await visible(page.getByRole("cell", { name: display, exact: true }).first());
  const dupont = page.getByRole("table", { name: "杜邦分析", exact: true });
  await visible(dupont.getByRole("cell", { name: fa5.expected.dupont.product, exact: true }));
  await expectNarrow(page);
  const { currentRatio, returnOnEquity } = fa5.expected.ratios;
  const { netMargin, assetTurnover, equityMultiplier } = fa5.expected.dupont;
  const quotes = [currentRatio, returnOnEquity].map(({ display }) => display);
  quotes.push(netMargin, assetTurnover, equityMultiplier);
  await interpretStatements(page, guard, "FA-5", quotes);
}

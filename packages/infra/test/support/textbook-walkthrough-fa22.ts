// FAMA-43 (D1129 AC6, AC7) FA-22, the intangible assets step of the financial-accounting walk
// (zh, red), by keyboard alone: "打开 FA-22" in the companies list fills the sample, the spending
// table shows year 1's 590,000.00 expense and the schedule year 3's 70,000.00 impairment, Tab
// reaches every input and the impairment tick, and ✦ opened by Enter quotes both; Esc returns
// focus to ✦. At 390 px, in Chinese (red) and in English (green), the page does not overflow and
// no amount or header word is broken across lines (S59 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa22IntangibleAsset } from "@erp/core/textbook";
import { intangibleAssetsEn as en } from "../../../web/src/intangible/intangible-assets-labels-en.ts";
import { intangibleAssetsZh as zh } from "../../../web/src/intangible/intangible-assets-labels.ts";
import { expectNoOverflow } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa22IntangibleAsset;
const quotes = [expected.firstYearExpense, expected.impairment?.loss ?? ""];
const table = (page: Page, t: typeof zh | typeof en, caption: "spending" | "schedule") =>
  page.getByRole("table", { name: t[`intangible.${caption}`], exact: true });

/** Year 1's expense in the spending table and year 3's impairment in the schedule. */
async function expectFigures(page: Page, t: typeof zh | typeof en) {
  const firstYear = table(page, t, "spending").getByRole("row", {
    name: t["intangible.row.firstYear"],
  });
  await visible(firstYear);
  assert.equal(await firstYear.getByRole("cell").textContent(), money(expected.firstYearExpense));
  const yearThree = table(page, t, "schedule").getByRole("row").nth(3);
  const cells = await yearThree.getByRole("cell").allTextContents();
  assert.ok(
    cells.includes(money(quotes[1] ?? "")),
    `FA-22 year 3 impairment: ${cells.join(" | ")}`,
  );
}

/** Tab alone reaches every enabled input in the inputs card, the impairment tick among them. */
async function tabThroughInputs(page: Page) {
  const inputs = page.locator(".intangible-inputs input:not([disabled])");
  const reached = { inputs: 0, ticks: 0 };
  for (const input of await inputs.all()) {
    await tabTo(page, input);
    reached.inputs++;
    if ((await input.getAttribute("type")) === "checkbox") reached.ticks++;
  }
  // Name, three spendings, life, start month, the tick, test year and recoverable amount.
  assert.deepEqual(reached, { inputs: 9, ticks: 1 }, "FA-22: Tab reaches every input and the tick");
}

/** At 390 px in the page's current language: both tables, no broken word, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const layout = await brokenWords(page, ".intangible-table");
    assert.equal(layout.tables, 2, `FA-22 ${language}: spending table and schedule`);
    assert.deepEqual(layout.broken, [], `FA-22 ${language}: words kept on one line`);
    await expectNoOverflow(page, `FA-22 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects; the figures follow. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["intangible.title"], exact: true }));
  await expectTheme(page, theme);
  await expectFigures(page, t);
}

/** FA-22 from the list of `host`: the figures, Tab, ✦ by keyboard, 390 px in zh/red and en/green. */
export async function walkFa22(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-22", `#/intangible-assets?company=${host}`);
  await expectFigures(page, zh);
  await tabThroughInputs(page);
  await interpretStatements(page, guard, "FA-22", quotes, zh["intangible.explain"]);
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

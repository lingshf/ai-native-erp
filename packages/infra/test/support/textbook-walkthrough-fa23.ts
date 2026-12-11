// FAMA-46 (D1135 AC6, AC7) FA-23, the earnings per share step of the financial-accounting walk
// (zh, red), by keyboard alone: "打开 FA-23" in the companies list fills the sample, the figures
// show basic 1.00 and diluted 0.88 and the trials O1 then C1, Tab reaches every input, select and
// button, "添加股数变动" adds 变动 3 whose Remove Tab reaches and Enter removes, restoring the
// sample; ✦ opened by Enter quotes the figures and Esc returns focus to ✦. At 390 px, in Chinese
// (red) and in English (green), the page does not overflow and no amount or header word is broken
// across lines (S59 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa23EarningsPerShare } from "@erp/core/textbook";
import { earningsPerShareEn as en } from "../../../web/src/earnings/earnings-per-share-labels-en.ts";
import { earningsPerShareZh as zh } from "../../../web/src/earnings/earnings-per-share-labels.ts";
import { expectNoOverflow } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements, openFromList, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

type Text = typeof zh | typeof en;
const { expected } = fa23EarningsPerShare;
const quotes = [expected.basic, expected.steps[0]?.epsAfter ?? "", expected.diluted];
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Basic EPS in the figures table; the trials in order O1, C1, then diluted EPS as their last row. */
async function expectFigures(page: Page, t: Text) {
  const trialsTable = table(page, t["eps.process"]);
  for (const [inTable, label, value] of [
    [table(page, t["eps.results"]), t["eps.figure.basic"], expected.basic],
    [trialsTable, t["eps.figure.diluted"], expected.diluted],
  ] as const) {
    const row = inTable.getByRole("row", { name: label });
    await visible(row);
    const shown = await row.getByRole("cell").first().textContent();
    assert.equal(shown, money(value), `FA-23 ${label}`);
  }
  const trials = await trialsTable.locator("tbody th").allTextContents();
  assert.deepEqual(trials, ["O1", "C1"], "FA-23: O1 is tried before C1");
}

/**
 * Tab alone reaches every enabled control in the inputs card, in page order. FA-23 has 11
 * inputs (3 head fields, 2 change shares, 3 option and 3 bond fields), 2 month selects and 8
 * buttons (4 Removes, 3 Adds, "载入 FA-23"); a third change adds an input, a select and a Remove.
 */
async function tabThroughInputs(page: Page, changes: 2 | 3) {
  const controls = page.locator(".eps-inputs :is(input, select, button):not([disabled])");
  const reached = { INPUT: 0, SELECT: 0, BUTTON: 0 };
  for (const control of await controls.all()) {
    await tabTo(page, control);
    const tag = await control.evaluate((element) => element.tagName);
    reached[tag as keyof typeof reached]++;
  }
  const extra = changes - 2;
  const expectedReach = { INPUT: 11 + extra, SELECT: 2 + extra, BUTTON: 8 + extra };
  assert.deepEqual(reached, expectedReach, "FA-23: Tab reaches every control");
}

/** By keyboard: add 变动 3, Tab through it, then Enter on its Remove restores the sample. */
async function addAndRemoveChange(page: Page) {
  await activate(page, button(page, zh["eps.add.changes"]));
  const remove = button(page, zh["eps.remove"].replace("{code}", "变动 3"));
  await visible(remove);
  await tabThroughInputs(page, 3);
  await activate(page, remove);
  await remove.waitFor({ state: "detached" });
  await expectFigures(page, zh);
  await tabThroughInputs(page, 2);
}

/** At 390 px in the page's current language: both tables, no broken word, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const layout = await brokenWords(page, ".eps-table");
    assert.equal(layout.tables, 2, `FA-23 ${language}: the figures and the trials`);
    assert.deepEqual(layout.broken, [], `FA-23 ${language}: words kept on one line`);
    await expectNoOverflow(page, `FA-23 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects; the figures follow. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["eps.title"], exact: true }));
  await expectTheme(page, theme);
  await expectFigures(page, t);
}

/** FA-23 from the list of `host`: figures, Tab, add/remove, ✦ by keyboard, 390 px in zh and en. */
export async function walkFa23(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-23", `#/earnings-per-share?company=${host}`);
  await expectFigures(page, zh);
  await tabThroughInputs(page, 2);
  await addAndRemoveChange(page);
  await interpretStatements(page, guard, "FA-23", quotes, zh["eps.explain"]);
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

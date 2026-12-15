// FAMA-46 (D1135 AC6, AC7) FA-23, the earnings per share step of the financial-accounting walk
// (zh, red), by keyboard alone: "打开 FA-23" in the companies list fills the sample, the figures
// show basic 1.00 and diluted 0.88 and the trials O1 then C1, Tab reaches every input, select and
// button; the three state changes (4 changes, then 2 and 0 options, then bonds) disable and enable
// Add and are undone, restoring the sample; ✦ opened by Enter quotes the figures and Esc returns
// focus to ✦. At 390 px, in Chinese (red) and in English (green), the page does not overflow and
// no amount or header word is broken across lines (S59 rule 3). Nothing is written.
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

type List = "changes" | "options" | "convertibles";
type Rows = Record<List, number>;
const sampleRows: Rows = { changes: 2, options: 1, convertibles: 1 };
const maxRows: Rows = { changes: 4, options: 2, convertibles: 2 };
const addButton = (page: Page, list: List) => button(page, zh[`eps.add.${list}`]);
const removeButton = (page: Page, code: string) =>
  button(page, zh["eps.remove"].replace("{code}", code));

/**
 * Tab alone reaches every enabled control in the inputs card, in page order: 3 head inputs, per
 * change an input, a month select and a Remove, per option or bond 3 inputs and a Remove, each
 * list's Add while below its maximum, and "载入教学样例 FA-23".
 */
async function tabThroughInputs(page: Page, rows: Rows = sampleRows) {
  const controls = page.locator(".eps-inputs :is(input, select, button):not([disabled])");
  const reached = { INPUT: 0, SELECT: 0, BUTTON: 0 };
  for (const control of await controls.all()) {
    await tabTo(page, control);
    const tag = await control.evaluate((element) => element.tagName);
    reached[tag as keyof typeof reached]++;
  }
  const lists = Object.keys(rows) as List[];
  const potential = rows.options + rows.convertibles;
  const removes = rows.changes + potential;
  const adds = lists.filter((list) => rows[list] < maxRows[list]).length;
  const expectedReach = {
    INPUT: 3 + rows.changes + 3 * potential,
    SELECT: rows.changes,
    BUTTON: removes + adds + 1,
  };
  assert.deepEqual(
    reached,
    expectedReach,
    `FA-23: Tab reaches every control of ${JSON.stringify(rows)}`,
  );
}

async function expectAdd(page: Page, list: List, enabled: boolean) {
  assert.equal(
    await addButton(page, list).isEnabled(),
    enabled,
    `FA-23: ${list} Add enabled ${enabled}`,
  );
}

async function addRow(page: Page, list: List, code: string) {
  await activate(page, addButton(page, list));
  await visible(removeButton(page, code));
}

async function removeRow(page: Page, code: string) {
  const remove = removeButton(page, code);
  await activate(page, remove);
  await remove.waitFor({ state: "detached" });
}

/** State change 1: Add twice to 4 changes disables Add; Tab reaches row 4; removing back to 2 enables it. */
async function fillChanges(page: Page) {
  await addRow(page, "changes", "变动 3");
  await addRow(page, "changes", "变动 4");
  await expectAdd(page, "changes", false);
  await tabThroughInputs(page, { ...sampleRows, changes: 4 });
  await removeRow(page, "变动 4");
  await removeRow(page, "变动 3");
  await expectAdd(page, "changes", true);
  await expectFigures(page, zh);
  await tabThroughInputs(page);
}

/**
 * State changes 2 and 3: Add a second option (bond) disables Add; removing it enables Add; removing
 * the first leaves only the other kind in the trials; Add brings a row back, "载入教学样例 FA-23" the
 * sample.
 */
async function fillAndEmpty(page: Page, list: "options" | "convertibles", prefix: "O" | "C") {
  const other = prefix === "O" ? "C1" : "O1";
  await addRow(page, list, `${prefix}2`);
  await expectAdd(page, list, false);
  await removeRow(page, `${prefix}2`);
  await expectAdd(page, list, true);
  await removeRow(page, `${prefix}1`);
  const trialRows = table(page, zh["eps.process"]).locator("tbody th");
  await trialRows.filter({ hasText: `${prefix}1` }).waitFor({ state: "detached" });
  assert.deepEqual(
    await trialRows.allTextContents(),
    [other],
    `FA-23: no ${prefix} row in the trials`,
  );
  await addRow(page, list, `${prefix}1`);
  await activate(page, button(page, zh["eps.sample"]));
  await expectFigures(page, zh);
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

/** FA-23 from the list of `host`: figures, Tab, the three state changes, ✦ by keyboard, 390 px in zh and en. */
export async function walkFa23(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-23", `#/earnings-per-share?company=${host}`);
  await expectFigures(page, zh);
  await tabThroughInputs(page);
  await fillChanges(page);
  await fillAndEmpty(page, "options", "O");
  await fillAndEmpty(page, "convertibles", "C");
  await interpretStatements(page, guard, "FA-23", quotes, zh["eps.explain"]);
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

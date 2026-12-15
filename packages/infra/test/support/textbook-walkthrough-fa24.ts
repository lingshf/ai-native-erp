// FAMA-48 (D1141 AC 7, 8, 9) FA-24, the provisions step of the financial-accounting walk (zh, red),
// by keyboard alone: "打开 FA-24" in the companies list fills the sample; the tier line is in the
// accent colour and the figures show C 100,000.00 and A 30,000.00; Tab reaches every control. The
// three state changes (rules 24, 26): Add to five rows disables Add with the focus on the new
// amount, Remove moves the focus to the row before (the next for row 1) down to one row whose
// Remove is disabled (then "载入教学样例 FA-24" restores the sample), and switching to the range basis
// swaps the rows for the range and back restores them; ✦ opened by Enter quotes the figures with
// the tables clear of the panel (rule 28), and Esc returns focus to ✦. At 390 px with case 11, in
// Chinese (red) and in English (green), nothing overflows and no amount or header word is broken
// across lines (S59 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { fa24Contrasts, fa24Outcomes, fa24Provisions } from "@erp/core/textbook";
import { provisionsEn as en } from "../../../web/src/provisions/provisions-labels-en.ts";
import { provisionsZh as zh } from "../../../web/src/provisions/provisions-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements, openFromList, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

type Text = typeof zh | typeof en;
const { expected } = fa24Provisions;
const SAMPLE_ROWS = 3;
const MAX_ROWS = 5;
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const amounts = (page: Page) => page.locator(".prov-outcomes input[id$='-amount']");
const removeButton = (page: Page, n: number) =>
  button(page, zh["prov.remove"].replace("{n}", String(n)));
const isFocused = (target: Locator) =>
  target.evaluate((element) => element === document.activeElement);
/** ✦ is blocked (an empty new row) or usable, by its aria-disabled. */
async function expectExplain(page: Page, usable: boolean, step: string) {
  const blocked = await button(page, zh["prov.explain"]).getAttribute("aria-disabled");
  assert.equal(blocked === "true", !usable, `FA-24 ${step}: ✦ ${usable ? "usable" : "blocked"}`);
}

/** The figure in the row `label` of the table named `name`. */
async function expectFigure(page: Page, name: string, label: string, value: string) {
  const row = table(page, name).getByRole("row", { name: label });
  await visible(row);
  assert.equal(await row.getByRole("cell").first().textContent(), money(value), `FA-24 ${label}`);
}

/** C 100,000.00 and A 30,000.00; the recognised tier line in the theme's accent colour. */
async function expectFigures(page: Page, t: Text) {
  await expectFigure(page, t["prov.discounting"], t["prov.figure.carrying"], expected.carrying);
  const asset = t["prov.figure.reimbursementAsset"];
  await expectFigure(page, t["prov.reimbursementTable"], asset, expected.reimbursementAsset);
  const colours = await page.locator(".prov-tier-recognise").evaluate((tier) => {
    const probe = document.createElement("span");
    probe.style.color = "var(--color-primary)";
    tier.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return { tier: getComputedStyle(tier).color, accent };
  });
  assert.equal(colours.tier, colours.accent, "FA-24: the recognised tier is in the accent colour");
}

/**
 * Tab alone reaches every enabled control of the inputs card in page order: the basis select,
 * per row an amount, a probability and Remove (none when one row is left), Add below five rows,
 * the five common inputs and "载入教学样例 FA-24"; with the range basis, its two bounds instead of rows.
 */
async function tabThroughInputs(page: Page, rows: number | "range" = SAMPLE_ROWS) {
  const controls = page.locator(".prov-inputs :is(input, select, button):not([disabled])");
  const reached = { INPUT: 0, SELECT: 0, BUTTON: 0 };
  for (const control of await controls.all()) {
    await tabTo(page, control);
    const tag = await control.evaluate((element) => element.tagName);
    reached[tag as keyof typeof reached]++;
  }
  const expectedReach =
    rows === "range"
      ? { INPUT: 2 + 5, SELECT: 1, BUTTON: 1 }
      : {
          INPUT: 2 * rows + 5,
          SELECT: 1,
          BUTTON: (rows > 1 ? rows : 0) + (rows < MAX_ROWS ? 1 : 0) + 1,
        };
  assert.deepEqual(reached, expectedReach, `FA-24: Tab reaches every control with ${rows} rows`);
}

/** State change 1: Add twice to five rows; each new amount takes the focus; Add is then disabled. */
async function addToFive(page: Page) {
  const add = button(page, zh["prov.add"]);
  for (let rows = SAMPLE_ROWS + 1; rows <= MAX_ROWS; rows++) {
    await activate(page, add);
    await visible(removeButton(page, rows));
    assert.ok(await isFocused(amounts(page).nth(rows - 1)), `FA-24: row ${rows}'s amount focused`);
  }
  assert.equal(await add.isEnabled(), false, "FA-24: Add disabled at five rows");
  await expectExplain(page, false, "five rows, two empty");
  await tabThroughInputs(page, MAX_ROWS);
}

/** Remove row `n` of `rows` by keyboard; the focus lands on the amount of row `focusedRow`. */
async function removeRowByKeys(page: Page, n: number, rows: number, focusedRow: number) {
  await activate(page, removeButton(page, n));
  await removeButton(page, rows).waitFor({ state: "detached" });
  const focused = await isFocused(amounts(page).nth(focusedRow - 1));
  assert.ok(focused, `FA-24: removing row ${n} of ${rows} focuses row ${focusedRow}`);
}

/** State change 2: Remove rows 5 and 4; the focus moves to the row before; Add is enabled again. */
async function removeToThree(page: Page) {
  for (let rows = MAX_ROWS; rows > SAMPLE_ROWS; rows--)
    await removeRowByKeys(page, rows, rows, rows - 1);
  assert.ok(await button(page, zh["prov.add"]).isEnabled(), "FA-24: Add enabled below five");
  await expectExplain(page, true, "back to the sample's rows");
}

/**
 * State change 2, continued: Remove row 3 (focus to row 2), then row 1 (focus to the next row,
 * now row 1); the last row's Remove is disabled and ✦ waits for the probabilities to add to 100.
 * "载入教学样例 FA-24" then restores the sample for the rest of the walk.
 */
async function removeToOneAndReload(page: Page) {
  await removeRowByKeys(page, SAMPLE_ROWS, SAMPLE_ROWS, SAMPLE_ROWS - 1);
  await removeRowByKeys(page, 1, 2, 1);
  const left = await amounts(page).evaluateAll((inputs) =>
    inputs.map((input) => (input as HTMLInputElement).value),
  );
  assert.deepEqual(left, [fa24Outcomes[1].amount], "FA-24: the sample's row 2 is left");
  assert.equal(await removeButton(page, 1).isDisabled(), true, "FA-24: the last Remove disabled");
  await expectExplain(page, false, "one row, probabilities short of 100");
  await tabThroughInputs(page, 1);
  await activate(page, button(page, zh["prov.sample"]));
  await expectFigures(page, zh);
  await expectExplain(page, true, "the sample reloaded");
}

/**
 * State change 3: the basis select by ArrowDown to the range swaps the rows for its two bounds,
 * with no row control left to focus; ArrowUp back restores the sample's rows and figures.
 */
async function switchToRangeAndBack(page: Page) {
  const select = page.locator("#prov-mode");
  await tabTo(page, select);
  await page.keyboard.press("ArrowDown");
  await page.locator("#prov-low").waitFor();
  assert.equal(await amounts(page).count(), 0, "FA-24: no row control with the range basis");
  await expectExplain(page, false, "an empty range");
  await tabThroughInputs(page, "range");
  await tabTo(page, select);
  await page.keyboard.press("ArrowUp");
  await amounts(page).first().waitFor();
  const restored = await amounts(page).evaluateAll((inputs) =>
    inputs.map((input) => (input as HTMLInputElement).value),
  );
  const sample = fa24Outcomes.map(({ amount }) => amount);
  assert.deepEqual(restored, sample, "FA-24: the sample's rows come back");
  await expectFigures(page, zh);
  await expectExplain(page, true, "the rows restored");
  await tabThroughInputs(page);
}

/** With the panel open, every figure table and the rows' table end at the panel (rule 28). */
const keepsTablesClear = (page: Page) => async (panel: Locator) => {
  const frames = page.locator(".prov .grid-wrap");
  for (const frame of await frames.all()) {
    const cells = (await frame.locator(".prov-outcomes").count()) ? "input" : ".num";
    await expectFrameClear(frame, panel, { name: "FA-24 table", cells });
  }
  await expectNoOverflow(page, "FA-24");
};

/** Case 11 typed into the form: five rows at the limit, every common field at its widest. */
async function fillLargest(page: Page, t: Text) {
  const { inputs } = fa24Contrasts.largest;
  const add = button(page, t["prov.add"]);
  while (await add.isEnabled()) await add.click();
  for (const [k, row] of inputs.outcomes.entries()) {
    await amounts(page).nth(k).fill(row.amount);
    await page.locator(".prov-outcomes input[id$='-probability']").nth(k).fill(row.probability);
  }
  const { mode: _mode, outcomes: _rows, ...common } = inputs;
  for (const [field, value] of Object.entries(common))
    await page.locator(`#prov-${field}`).fill(value);
}

/** At 390 px in the page's current language with case 11: scroll inside, no break, no overflow. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fillLargest(page, { zh, en }[language]);
    for (const each of await page.locator(".prov table").all())
      await expectTableContained(page, each, `FA-24 ${language}`);
    const layout = await brokenWords(page, ".prov table");
    assert.equal(layout.tables, 4, `FA-24 ${language}: the rows and three figure tables`);
    assert.deepEqual(layout.broken, [], `FA-24 ${language}: words kept on one line`);
    await expectNoOverflow(page, `FA-24 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-24. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["prov.title"], exact: true }));
  await expectTheme(page, theme);
  await button(page, t["prov.sample"]).click();
  await expectFigures(page, t);
}

/** FA-24 from the list of `host`: figures, Tab, the three state changes, ✦, 390 px in zh and en. */
export async function walkFa24(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-24", `#/provisions?company=${host}`);
  await expectFigures(page, zh);
  await tabThroughInputs(page);
  await addToFive(page);
  await removeToThree(page);
  await removeToOneAndReload(page);
  await switchToRangeAndBack(page);
  const quotes = [expected.bestEstimate, expected.carrying, expected.reimbursementAsset];
  await interpretStatements(
    page,
    guard,
    "FA-24",
    quotes,
    zh["prov.explain"],
    keepsTablesClear(page),
  );
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

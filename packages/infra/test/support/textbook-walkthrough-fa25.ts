// FAMA-50 (D1149 AC 8, 9) FA-25, the borrowing costs step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-25" in the companies list fills the sample; the totals show
// capitalised 124,416.67 and expensed 331,833.33 and the suspended months are in the accent
// colour; Tab reaches every input and button of the inputs card; ✦ opened by Enter quotes the
// figures with every table clear of the panel (rule 28) and Esc returns focus to ✦. At 390 px
// with case 11, in Chinese (red) and in English (green), the capped note is in the accent colour,
// nothing overflows and no amount or header word is broken across lines (S59 rule 3). The four
// row operations are keyboard tests of their own (borrowing-costs-keys.test.tsx). Nothing is
// written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { fa25BorrowingCosts, fa25Contrasts } from "@erp/core/textbook";
import { borrowingCostsEn as en } from "../../../web/src/borrowing-costs/borrowing-costs-labels-en.ts";
import { borrowingCostsZh as zh } from "../../../web/src/borrowing-costs/borrowing-costs-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

type Text = typeof zh | typeof en;
type Rows = { general: number; expenditures: number };
const { expected, inputs } = fa25BorrowingCosts;
const SAMPLE_ROWS: Rows = {
  general: inputs.general.length,
  expenditures: inputs.expenditures.length,
};
const MAX_ROWS: Rows = { general: 3, expenditures: 5 };
/** The fields outside the two row tables: four months, the checkbox and the specific borrowing. */
const FORM_INPUTS = 4 + 1 + 3;
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const figureTable = (page: Page, id: string) => page.locator(`table[aria-labelledby='${id}']`);

/** The figure beside the row header `label` in the figure table `id`. */
async function expectFigure(page: Page, id: string, label: string, value: string) {
  const header = page.getByRole("rowheader", { name: label, exact: true });
  const row = figureTable(page, id).getByRole("row").filter({ has: header });
  await visible(row);
  assert.equal(await row.getByRole("cell").first().textContent(), value, `FA-25 ${label}`);
}

/** Whether `target`'s text is in the theme's accent colour. */
const inAccent = (target: Locator) =>
  target.evaluate((element) => {
    const probe = document.createElement("span");
    probe.style.color = "var(--color-primary)";
    element.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return getComputedStyle(element).color === accent;
  });

/** The totals 124,416.67 and 331,833.33; the suspended months in the accent colour. */
async function expectFigures(page: Page, t: Text) {
  const totals = "bc-totals-table";
  await expectFigure(
    page,
    totals,
    t["bc.figure.totalCapitalised"],
    money(expected.totalCapitalised),
  );
  await expectFigure(page, totals, t["bc.figure.totalExpensed"], money(expected.totalExpensed));
  const suspended = figureTable(page, "bc-period-table").locator("td.bc-emphasis");
  assert.ok(await inAccent(suspended), "FA-25: the suspended months are in the accent colour");
}

/**
 * Tab alone reaches every enabled control of the inputs card in page order: the form's fields,
 * per row two fields and Remove (none on the last expenditure), each list's Add below its
 * maximum, and "载入教学样例 FA-25".
 */
async function tabThroughInputs(page: Page, rows: Rows = SAMPLE_ROWS) {
  const controls = page.locator(".bc-inputs :is(input, button):not([disabled])");
  const reached = { INPUT: 0, BUTTON: 0 };
  for (const control of await controls.all()) {
    await tabTo(page, control);
    const tag = await control.evaluate((element) => element.tagName);
    reached[tag as keyof typeof reached]++;
  }
  const removes = rows.general + (rows.expenditures > 1 ? rows.expenditures : 0);
  const lists = Object.keys(rows) as (keyof Rows)[];
  const adds = lists.filter((list) => rows[list] < MAX_ROWS[list]).length;
  const expectedReach = {
    INPUT: FORM_INPUTS + 2 * (rows.general + rows.expenditures),
    BUTTON: removes + adds + 1,
  };
  assert.deepEqual(
    reached,
    expectedReach,
    `FA-25: Tab reaches every control of ${JSON.stringify(rows)}`,
  );
}

/** With the panel open, the row tables and every figure table end at the panel (rule 28). */
const keepsTablesClear = (page: Page) => async (panel: Locator) => {
  for (const frame of await page.locator(".bc .grid-wrap").all()) {
    const cells = (await frame.locator(".bc-rows").count()) ? "input" : ".num";
    await expectFrameClear(frame, panel, { name: "FA-25 table", cells });
  }
  await expectNoOverflow(page, "FA-25");
};

const field = (page: Page, path: string) => page.locator(`#bc-${path.replaceAll(".", "-")}`);

/** Case 11 typed into the form: every row at its limit, every amount at its widest. */
async function fillLargest(page: Page, t: Text) {
  const { inputs: largest } = fa25Contrasts.largest;
  for (const [list, add] of [
    ["general", "bc.addGeneral"],
    ["expenditures", "bc.addExpenditure"],
  ] as const) {
    const adding = button(page, t[add]);
    while (await adding.isEnabled()) await adding.click();
    for (const [k, row] of largest[list].entries())
      for (const [name, value] of Object.entries(row))
        await field(page, `${list}.${k}.${name}`).fill(value);
  }
  await field(page, "interruption.from").fill("");
  await field(page, "interruption.to").fill("");
  for (const [name, value] of Object.entries(largest.specific))
    await field(page, `specific.${name}`).fill(value);
  const total = t["bc.figure.totalCapitalised"];
  await expectFigure(
    page,
    "bc-totals-table",
    total,
    money(fa25Contrasts.largest.expected.totalCapitalised),
  );
}

/** At 390 px in the page's language with case 11: capped in accent, no break, no overflow. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fillLargest(page, { zh, en }[language]);
    const capped = page.locator(".bc-results p.bc-emphasis").first();
    assert.ok(await inAccent(capped), `FA-25 ${language}: the capped note is in the accent colour`);
    for (const each of await page.locator(".bc table").all())
      await expectTableContained(page, each, `FA-25 ${language}`);
    const layout = await brokenWords(page, ".bc table");
    assert.equal(layout.tables, 6, `FA-25 ${language}: two row tables and four figure tables`);
    assert.deepEqual(layout.broken, [], `FA-25 ${language}: words kept on one line`);
    await expectNoOverflow(page, `FA-25 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-25. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["bc.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await button(page, t["bc.sample"]).click();
  await expectFigures(page, t);
}

/** FA-25 from the list of `host`: figures, Tab, ✦ with the tables clear, 390 px in zh and en. */
export async function walkFa25(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-25", `#/borrowing-costs?company=${host}`);
  await expectFigures(page, zh);
  await tabThroughInputs(page);
  const quotes = [
    expected.totalCapitalised,
    expected.totalExpensed,
    expected.capitalisationRate ?? "",
  ];
  await interpretStatements(page, guard, "FA-25", quotes, zh["bc.explain"], keepsTablesClear(page));
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

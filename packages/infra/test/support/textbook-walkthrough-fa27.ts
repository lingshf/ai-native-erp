// FAMA-54 (D1183 AC 8, 9) FA-27, the investment property step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-27" in the companies list fills the sample; year 3 shows the cost
// model's depreciation 500,000.00 and carrying amount 8,500,000.00 and a cumulative difference of
// 2,700,000.00; Tab reaches the four inputs, the three fair values and "载入教学样例 FA-27"; ✦ opened by
// Enter quotes the figures with the table clear of the panel (rule 28) and Esc returns focus to ✦.
// At 390 px with case 11 (ten years swinging by 14-character amounts), in Chinese (red) and in
// English (green), the falls are in the accent colour, the table scrolls inside its frame, nothing
// overflows and no amount or header word is broken across lines. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fa27Contrasts,
  fa27InvestmentProperty,
  type InvestmentPropertySampleInputs,
} from "@erp/core/textbook";
import { investmentPropertyEn as en } from "../../../web/src/investment-property/investment-property-labels-en.ts";
import { investmentPropertyZh as zh } from "../../../web/src/investment-property/investment-property-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

type Text = typeof zh | typeof en;
const { expected } = fa27InvestmentProperty;
const FIELDS = ["cost", "residual", "life", "years"] as const;
const table = (page: Page) => page.locator(".ip-table");

/** Year 3's six amounts, as shown. */
async function expectLastYear(page: Page, t: Text) {
  const name = t["ip.yearN"].replace("{n}", "3");
  const header = page.getByRole("rowheader", { name, exact: true });
  const row = table(page).getByRole("row").filter({ has: header });
  await visible(row);
  const { depreciation, changes, differences, end, totals } = expected;
  assert.deepEqual(
    await row.getByRole("cell").allTextContents(),
    [
      depreciation[2],
      end.costCarrying,
      end.fairValue,
      changes[2],
      differences[2],
      totals.difference,
    ].map((amount) => money(amount ?? "")),
    "FA-27 year 3",
  );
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

/** Tab alone reaches the four inputs, the fair values and "载入教学样例 FA-27" in page order. */
async function tabThroughInputs(page: Page) {
  const controls = page.locator(".ip-inputs :is(input, button):not([disabled])");
  const reached: string[] = [];
  for (const control of await controls.all()) {
    await tabTo(page, control);
    reached.push(await control.evaluate((element) => element.id || element.tagName));
  }
  const fairValues = expected.depreciation.map((_, at) => `ip-fairValues-${at}`);
  const ids = [...FIELDS.map((field) => `ip-${field}`), ...fairValues, "BUTTON"];
  assert.deepEqual(reached, ids, "FA-27 Tab");
}

/** With the panel open, the year table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".ip .grid-wrap");
  await expectFrameClear(frame, panel, { name: "FA-27 schedule", cells: ".num" });
  await expectNoOverflow(page, "FA-27");
};

/** Fills the four inputs; m first, so that the fair value cells exist. */
async function fill(page: Page, input: InvestmentPropertySampleInputs) {
  const { fairValues, ...fields } = input;
  const values = { ...fields, years: String(fairValues.length) };
  for (const field of FIELDS) await page.locator(`#ip-${field}`).fill(values[field]);
  for (const [at, value] of fairValues.entries())
    await page.locator(`#ip-fairValues-${at}`).fill(value);
}

/** At 390 px in the page's language with case 11: accent, no break, no overflow. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fill(page, fa27Contrasts.swings.inputs);
    await visible(table(page).locator("tbody tr").nth(9));
    const fall = table(page).locator("td.ip-emphasis").first();
    assert.ok(await inAccent(fall), `FA-27 ${language}: a fall in the accent colour`);
    await expectTableContained(page, table(page), `FA-27 ${language}`);
    const layout = await brokenWords(page, ".ip-table");
    assert.equal(layout.tables, 1, `FA-27 ${language}: the year table`);
    assert.deepEqual(layout.broken, [], `FA-27 ${language}: words kept on one line`);
    await expectNoOverflow(page, `FA-27 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-27. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["ip.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["ip.sample"], exact: true }).click();
  await expectLastYear(page, t);
}

/** FA-27 from the list of `host`: year 3, Tab, ✦ with the table clear, 390 px in zh and en. */
export async function walkFa27(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-27", `#/investment-property?company=${host}`);
  await expectLastYear(page, zh);
  await tabThroughInputs(page);
  const { end, totals } = expected;
  const quotes = [end.costCarrying, totals.costDepreciation, totals.difference];
  await interpretStatements(page, guard, "FA-27", quotes, zh["ip.explain"], keepsTableClear(page));
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

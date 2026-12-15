// FAMA-52 (D1173 AC 8, 9) FA-26, the government-grant step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-26" in the companies list fills the sample; year 1 shows gross
// depreciation 120,000.00, release 60,000.00 and a net 60,000.00 equal to the net method's; Tab
// reaches the four inputs and "载入教学样例 FA-26"; ✦ opened by Enter quotes the figures with the table
// clear of the panel (rule 28) and Esc returns focus to ✦. At 390 px with case 10 (50 years,
// 14-character amounts), in Chinese (red) and in English (green), the rounding differences are in
// the accent colour, the table scrolls inside its frame, nothing overflows and no amount or
// header word is broken across lines. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type GovernmentGrantSampleInputs,
  fa26Contrasts,
  fa26GovernmentGrant,
} from "@erp/core/textbook";
import { governmentGrantEn as en } from "../../../web/src/government-grant/government-grant-labels-en.ts";
import { governmentGrantZh as zh } from "../../../web/src/government-grant/government-grant-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

type Text = typeof zh | typeof en;
const { firstYear } = fa26GovernmentGrant.expected;
const FIELDS = ["cost", "residual", "life", "grant"] as const;
const table = (page: Page) => page.locator(".gg-table");

/** Year 1's five amounts, as shown. */
async function expectFirstYear(page: Page, t: Text) {
  const name = t["gg.yearN"].replace("{n}", "1");
  const header = page.getByRole("rowheader", { name, exact: true });
  const row = table(page).getByRole("row").filter({ has: header });
  await visible(row);
  const { grossDepreciation, release, grossNet, netDepreciation } = firstYear;
  assert.deepEqual(
    await row.getByRole("cell").allTextContents(),
    [grossDepreciation, release, grossNet, netDepreciation, "0.00"].map(money),
    "FA-26 year 1",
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

/** Tab alone reaches the four inputs and "载入教学样例 FA-26" in page order. */
async function tabThroughInputs(page: Page) {
  const controls = page.locator(".gg-inputs :is(input, button):not([disabled])");
  const reached: string[] = [];
  for (const control of await controls.all()) {
    await tabTo(page, control);
    reached.push(await control.evaluate((element) => element.id || element.tagName));
  }
  assert.deepEqual(reached, [...FIELDS.map((field) => `gg-${field}`), "BUTTON"], "FA-26 Tab");
}

/** With the panel open, the year table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".gg .grid-wrap");
  await expectFrameClear(frame, panel, { name: "FA-26 schedule", cells: ".num" });
  await expectNoOverflow(page, "FA-26");
};

async function fill(page: Page, input: GovernmentGrantSampleInputs) {
  for (const field of FIELDS) await page.locator(`#gg-${field}`).fill(input[field]);
}

/** At 390 px in the page's language with case 10: accent, no break, no overflow. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fill(page, fa26Contrasts.widest.inputs);
    await visible(table(page).locator("tbody tr").nth(49));
    const difference = table(page).locator("td.gg-emphasis").first();
    assert.ok(await inAccent(difference), `FA-26 ${language}: a difference in the accent colour`);
    await expectTableContained(page, table(page), `FA-26 ${language}`);
    const layout = await brokenWords(page, ".gg-table");
    assert.equal(layout.tables, 1, `FA-26 ${language}: the year table`);
    assert.deepEqual(layout.broken, [], `FA-26 ${language}: words kept on one line`);
    await expectNoOverflow(page, `FA-26 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-26. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["gg.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["gg.sample"], exact: true }).click();
  await expectFirstYear(page, t);
}

/** FA-26 from the list of `host`: year 1, Tab, ✦ with the table clear, 390 px in zh and en. */
export async function walkFa26(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-26", `#/government-grants?company=${host}`);
  await expectFirstYear(page, zh);
  await tabThroughInputs(page);
  const quotes = [firstYear.grossDepreciation, firstYear.release, firstYear.netDepreciation];
  await interpretStatements(page, guard, "FA-26", quotes, zh["gg.explain"], keepsTableClear(page));
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}

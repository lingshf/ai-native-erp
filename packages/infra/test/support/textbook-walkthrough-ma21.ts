// FAMA-51 (D1166 AC 9, 10) MA-21, the high-low step of the management-accounting walk (en, green),
// by keyboard alone: "Open MA-21" in the companies list opens by Tab and Enter and fills the
// sample; the breakdown shows b 2.1000, a 6,300.00 and y0 19,950.00; Tab reaches every input,
// button and "Load teaching sample MA-21" in page order. ✦ opened by Enter quotes b, a and y0
// without covering the breakdown (PANEL-01); Esc returns focus to ✦. At 390 px, in English and in
// Chinese, the 12-row widest input and the widest results (cases 14, 15) scroll inside their tables
// only, nothing overflows and no number or header word is broken (rule 28). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expect } from "vitest";
import { type HighLowSampleInputs, ma21Contrasts, ma21HighLow } from "@erp/core/textbook";
import { highLowEn as en } from "../../../web/src/high-low/high-low-labels-en.ts";
import { highLowZh as zh } from "../../../web/src/high-low/high-low-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = ma21HighLow;
const MAX_ROWS = 12;
const breakdown = (page: Page) => page.locator('.hl-table[aria-labelledby="hl-breakdown-table"]');

/** The breakdown's b, a and y0, as shown. */
async function expectFigures(page: Page) {
  const read = () => breakdown(page).locator("td").allTextContents();
  const shown = [
    expected.variableRate,
    money(expected.fixedCost),
    money(expected.forecastCost ?? ""),
  ];
  await expect.poll(read, { message: "MA-21: b, a and y0", timeout: 10_000 }).toEqual(shown);
}

/** Tab alone reaches every enabled input and button of the inputs card in page order. */
async function tabOrder(page: Page) {
  const controls = page.locator(".hl-inputs :is(input, button):not([disabled])");
  const reached: string[] = [];
  for (const control of await controls.all()) {
    await tabTo(page, control);
    reached.push(await control.evaluate((element) => element.id || element.textContent || ""));
  }
  return reached;
}

/**
 * Twelve periods whose every activity and cost has the most digits allowed, the cost peak in the
 * low period (extremes `different`) and the forecast 0 outside the range: the widest input.
 */
const widestInput: HighLowSampleInputs = {
  rows: Array.from({ length: MAX_ROWS }, (_, index) => ({
    activity: `${999_999_988 + index}`,
    cost: index === 0 ? "999999999.99" : `${999_999_900 + index}.99`,
  })),
  forecast: "0",
};

/** Types `input` into the form, adding or removing periods with the page's own buttons. */
async function fillForm(page: Page, input: HighLowSampleInputs) {
  const rows = page.locator(".hl-rows tbody tr");
  while ((await rows.count()) < input.rows.length) await page.locator(".hl-actions button").click();
  while ((await rows.count()) > input.rows.length) await rows.last().getByRole("button").click();
  for (const [index, { activity, cost }] of input.rows.entries()) {
    await page.locator(`#hl-rows-${index}-activity`).fill(activity);
    await page.locator(`#hl-rows-${index}-cost`).fill(cost);
  }
  await page.locator("#hl-forecast").fill(input.forecast ?? "");
}

/** The current form and results at 390 px: scroll inside, no break, no overflow. */
async function expectLaidOut(page: Page, name: string) {
  await visible(breakdown(page));
  await expectTableContained(page, page.locator(".hl-rows"), name);
  for (const table of await page.locator(".hl-table").all())
    await expectTableContained(page, table, name);
  const layout = await brokenWords(page, ".hl-rows, .hl-table");
  assert.equal(layout.tables, 3, `${name}: periods, points and breakdown`);
  assert.deepEqual(layout.broken, [], `${name}: words kept on one line`);
  await expectNoOverflow(page, `${name} at 390 px`);
}

/** At 390 px in the page's current language: the widest input, then cases 14 and 15. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const cases = [
      ["12 rows", widestInput],
      ["case 14", ma21Contrasts.widestNegative.inputs],
      ["case 15", ma21Contrasts.widestPositive.inputs],
    ] as const;
    for (const [name, input] of cases) {
      await fillForm(page, input);
      await expectLaidOut(page, `MA-21 ${name} ${language}`);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["hl.title"];
  // The page title is the h2; the results h3 reads "计算结果" / "Results" (D1313).
  await visible(page.getByRole("heading", { name: title, exact: true, level: 2 }));
}

/** With the panel open: the breakdown's frame ends at the panel and no figure is under it. */
const keepsBreakdownClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: breakdown(page) });
  await expectFrameClear(frame, panel, { name: "MA-21 breakdown" });
  await expectNoOverflow(page, "MA-21");
};

/**
 * Opens MA-21 from the sample list at `list` by Tab and Enter, Tabs through every control, then
 * ✦ by keyboard (Esc returns focus), then 390 px in en and zh.
 */
export async function walkMa21(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-21`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/high-low"));
  await expectFigures(page);
  const order = await tabOrder(page);
  // 6 periods × (activity, cost, remove), add, the forecast and Load teaching sample MA-21.
  assert.equal(order.length, 21, "MA-21: every input and button");
  const quotes = [expected.variableRate, expected.fixedCost, expected.forecastCost ?? ""];
  const clear = keepsBreakdownClear(page);
  await interpretStatements(page, writes, "MA-21", quotes, en["hl.explain"], clear, "en");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}

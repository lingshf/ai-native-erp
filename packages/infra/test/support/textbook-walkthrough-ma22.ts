// FAMA-53 (D1174 AC 9, 10) MA-22, the sales-mix step of the management-accounting walk (en, green),
// by keyboard alone: "Open MA-22" in the companies list opens by Tab and Enter and fills the
// sample; the mix-unit table shows W 245.00, Q 600.00 and the break-even revenue 414,000.00; Tab
// reaches every input, button and "Load teaching sample MA-22" in page order. ✦ opened by Enter
// quotes W, Q and the revenue without covering the mix-unit table (PANEL-01); Esc returns focus to
// ✦. At 390 px, in English and in Chinese, case 11 (the widest figures) and the 6-row widest loss
// scroll inside their tables only, nothing overflows and no number or header word is broken
// (rule 28). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { expect } from "vitest";
import { ma22Contrasts, ma22SalesMix, type SalesMixSampleInputs } from "@erp/core/textbook";
import { salesMixEn as en } from "../../../web/src/sales-mix/sales-mix-labels-en.ts";
import { salesMixZh as zh } from "../../../web/src/sales-mix/sales-mix-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { activate, interpretStatements, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = ma22SalesMix;
const mixUnit = (page: Page) => page.locator('.sm-table[aria-labelledby="sm-mix-table"]');

/** The mix-unit table's W, S, ratio, break-even and target, as shown. */
async function expectFigures(page: Page) {
  const read = () => mixUnit(page).locator("td").allTextContents();
  const { breakEven, target } = expected;
  const shown = [
    money(expected.compositeMargin),
    money(expected.compositePrice),
    `${expected.ratio}%`,
    money(breakEven?.composite ?? ""),
    money(breakEven?.revenue ?? ""),
    money(target?.composite ?? ""),
    money(target?.revenue ?? ""),
  ];
  await expect.poll(read, { message: "MA-22: the mix unit", timeout: 10_000 }).toEqual(shown);
}

/** Tab alone reaches every enabled input and button of the inputs card in page order. */
async function tabOrder(page: Page) {
  const controls = page.locator(".sm-inputs :is(input, button):not([disabled])");
  const reached: string[] = [];
  for (const control of await controls.all()) {
    await tabTo(page, control);
    reached.push(await control.evaluate((element) => element.id || element.textContent || ""));
  }
  return reached;
}

/** Types `input` into the form, adding or removing products with the page's own buttons. */
async function fillForm(page: Page, input: SalesMixSampleInputs) {
  const rows = page.locator(".sm-rows tbody tr");
  const wanted = input.products.length;
  while ((await rows.count()) < wanted) await page.locator(".sm-actions button").click();
  while ((await rows.count()) > wanted) await rows.last().getByRole("button").click();
  for (const [index, { price, variableCost, mix }] of input.products.entries()) {
    await page.locator(`#sm-products-${index}-price`).fill(price);
    await page.locator(`#sm-products-${index}-variableCost`).fill(variableCost);
    await page.locator(`#sm-products-${index}-mix`).fill(mix);
  }
  await page.locator("#sm-fixedCosts").fill(input.fixedCosts);
  await page.locator("#sm-targetProfit").fill(input.targetProfit ?? "");
}

/** The current form and results at 390 px: scroll inside, no break, no overflow. */
async function expectLaidOut(page: Page, name: string) {
  await visible(mixUnit(page));
  await expectTableContained(page, page.locator(".sm-rows"), name);
  for (const table of await page.locator(".sm-table").all())
    await expectTableContained(page, table, name);
  const layout = await brokenWords(page, ".sm-rows, .sm-table");
  assert.equal(layout.tables, 3, `${name}: products, by product and mix unit`);
  assert.deepEqual(layout.broken, [], `${name}: words kept on one line`);
  await expectNoOverflow(page, `${name} at 390 px`);
}

/** At 390 px in the page's current language: case 11, then the 6-row widest loss. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const cases = [
      ["case 11", ma22Contrasts.widest.inputs],
      ["6 rows, widest loss", ma22Contrasts.widestLoss.inputs],
    ] as const;
    for (const [name, input] of cases) {
      await fillForm(page, input);
      await expectLaidOut(page, `MA-22 ${name} ${language}`);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["sm.title"];
  // The page title is the h2; the results h3 reads "计算结果" / "Results" (D1313).
  await visible(page.getByRole("heading", { name: title, exact: true, level: 2 }));
}

/** With the panel open: the mix-unit table's frame ends at the panel and no figure is under it. */
const keepsMixUnitClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: mixUnit(page) });
  await expectFrameClear(frame, panel, { name: "MA-22 mix unit" });
  await expectNoOverflow(page, "MA-22");
};

/**
 * Opens MA-22 from the sample list at `list` by Tab and Enter, Tabs through every control, then
 * ✦ by keyboard (Esc returns focus), then 390 px in en and zh.
 */
export async function walkMa22(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-22`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/sales-mix"));
  await expectFigures(page);
  const order = await tabOrder(page);
  // 3 products × (price, variable cost, mix, remove), add, F, T and Load teaching sample MA-22.
  assert.equal(order.length, 16, "MA-22: every input and button");
  const { breakEven } = expected;
  const quotes = [expected.compositeMargin, breakEven?.composite ?? "", breakEven?.revenue ?? ""];
  const clear = keepsMixUnitClear(page);
  await interpretStatements(page, writes, "MA-22", quotes, en["sm.explain"], clear, "en");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}

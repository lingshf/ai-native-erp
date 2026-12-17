// FAMA-70 (D1278) MA-29, the funding-need-forecast step of the management-accounting walk, by
// keyboard alone: "Open MA-29" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; ΔS 2,000,000.00, ΔA 1,200,000.00, ΔL 400,000.00, N
// 800,000.00, RE 360,000.00 and E 340,000.00. In Chinese, ✦ opened by Enter quotes N, RE and E
// and both claim sentences; Esc returns focus to ✦. P → 10 (a) leaves a surplus of 20,000.00,
// S1 → 9,000,000 (c) says sales fall, and clearing S0 leaves no result and blocks ✦ as incomplete.
// At 390 px, w2 in Chinese (green), w1 in Chinese (red) and w3 in English (red): every figure
// whole, the item column at least 8rem with no word broken inside it (D1253 ①), the table
// scrolling inside itself, nothing overflowing, and ✦ open covering the page. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type FundingNeedForecastContrast,
  ma29Contrasts,
  ma29FundingNeedForecast,
} from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  expectForecast,
  field,
  fillMa29,
  fnfTexts,
  forecastTable,
  opener,
  withPanel,
} from "./funding-need-forecast-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".fnf-table";
const sample = ma29FundingNeedForecast;
const { expected } = sample;

/** Steps 4–6 in Chinese: a's surplus of 20,000.00, c's falling sales, then an empty S0. */
async function expectContrasts(page: Page) {
  await field(page, "netProfitMargin").fill("10");
  await expectForecast(page, "zh", ma29Contrasts.surplus, "MA-29 a");
  await fillMa29(page, ma29Contrasts.decline.inputs);
  await expectForecast(page, "zh", ma29Contrasts.decline, "MA-29 c");
  await field(page, "baseSales").fill("");
  assert.equal(await forecastTable(page, "zh").count(), 0, "MA-29 S0 cleared: no result");
  const star = opener(page, "zh");
  assert.equal(await star.getAttribute("aria-disabled"), "true", "MA-29 S0 cleared: ✦ blocked");
  assert.equal(await star.getAttribute("title"), fnfTexts.zh["fnf.incomplete"], "MA-29 reason");
  await fillMa29(page, sample.inputs);
  await expectForecast(page, "zh", sample, "MA-29 back to the sample");
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, FundingNeedForecastContrast],
) {
  const at = `MA-29 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa29(page, witness.inputs);
    await expectForecast(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-29. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = fnfTexts[language];
  await visible(page.getByRole("heading", { name: t["fnf.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["fnf.sample"], exact: true }).click();
  await expectForecast(page, language, sample, `MA-29 ${language}`);
}

/** Opens MA-29 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa29(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-29`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/funding-need-forecast"));
  await expectForecast(page, "en", sample, "MA-29");
  assert.ok(!page.url().includes("sample="), "MA-29: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [expected.totalFinancingNeed, expected.retainedEarningsIncrease];
    const quotes = [...amounts, expected.externalFinancing].map(money);
    quotes.push(...claimSentences("zh", sample));
    await interpretStatements(page, writes, "MA-29", quotes, fnfTexts.zh["fnf.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w2", ma29Contrasts.w2]);
    await dress(page, "zh", "red");
    await expectNarrow(page, writes, "zh", ["w1", ma29Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w3", ma29Contrasts.w3]);
}

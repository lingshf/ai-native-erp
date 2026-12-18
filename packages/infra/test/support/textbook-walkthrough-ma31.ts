// FAMA-72 (D1290) MA-31, the stock-valuation step of the management-accounting walk, by keyboard
// alone: "Open MA-31" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; D1 2.10, V 42.00, P 40.00 and D 2.00. In Chinese, ✦ opened by Enter
// quotes V, D and D1 and both claim sentences; Esc returns focus to ✦. g → 0 (a) values the share
// under zero growth, not worth buying; P → 20 (c) makes no difference; g → 12 (n4) shows only the
// rule's text and blocks ✦ as out of scope; clearing D0 blocks ✦ naming the dividend. At 390 px,
// w1 in Chinese (green) and w2 in English (red): every figure whole, the item column at least 8rem
// with no word broken inside it (D1253 ①), the table scrolling inside itself, nothing
// overflowing, and ✦ open covering the page; then n4 in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma31Contrasts, ma31StockValuation, type StockValuationContrast } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectRuleBreak,
  expectValuation,
  field,
  fieldReason,
  fillMa31,
  svTexts,
  valuationTable,
  withPanel,
} from "./stock-valuation-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".sv-table";
const sample = ma31StockValuation;
const { expected } = sample;

/** Steps 4–7 in Chinese: a, c, the rule break n4, then an empty D0. */
async function expectContrasts(page: Page) {
  await field(page, "growthRate").fill("0");
  await expectValuation(page, "zh", ma31Contrasts.zeroGrowth, "MA-31 a");
  await field(page, "price").fill("20");
  await expectValuation(page, "zh", ma31Contrasts.zeroEqual, "MA-31 c");
  await field(page, "growthRate").fill("12");
  await expectRuleBreak(page, "zh", "MA-31 n4");
  await field(page, "dividend").fill("");
  assert.equal(await valuationTable(page, "zh").count(), 0, "MA-31 D0 cleared: no result");
  const reason = fieldReason("zh", "missing", "dividend");
  await expectBlockedReason(page, "zh", reason, "MA-31 D0 cleared");
  await fillMa31(page, sample.inputs);
  await expectValuation(page, "zh", sample, "MA-31 back to the sample");
}

/** At 390 px, n4 (g 12): only the rule's text, and ✦ blocked as out of scope. */
async function expectNarrowRuleBreak(page: Page, language: Language) {
  const at = `MA-31 n4 ${language} at 390 px`;
  await field(page, "growthRate").fill("12");
  await expectRuleBreak(page, language, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n4. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, StockValuationContrast],
) {
  const at = `MA-31 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa31(page, witness.inputs);
    await expectValuation(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa31(page, sample.inputs);
    await expectNarrowRuleBreak(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-31. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = svTexts[language];
  await visible(page.getByRole("heading", { name: t["sv.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["sv.sample"], exact: true }).click();
  await expectValuation(page, language, sample, `MA-31 ${language}`);
}

/** Opens MA-31 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa31(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-31`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/stock-valuation"));
  await expectValuation(page, "en", sample, "MA-31");
  assert.ok(!page.url().includes("sample="), "MA-31: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [expected.shareValue, expected.valueLessPrice, expected.nextDividend];
    const quotes = [...amounts.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-31", quotes, svTexts.zh["sv.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma31Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma31Contrasts.w2]);
}

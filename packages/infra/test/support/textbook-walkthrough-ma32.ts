// FAMA-73 (D1299) MA-32, the enterprise-valuation step of the management-accounting walk, by
// keyboard alone: "Open MA-32" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; the nine rows PV1 545.45 to Q 11,347.10. In Chinese, ✦ opened
// by Enter quotes PVTV, PVF, E and Q and both claim sentences; Esc returns focus to ✦. w → 30 and
// g → 0 (a) leave the terminal value not dominant and the equity not positive; ND → −500 (c) makes
// the equity positive; g → 30 (n4) shows only the rule's text and blocks ✦ as out of scope;
// clearing ND blocks ✦ naming the net debt. At 390 px, w1 in Chinese (green) and w2 in English
// (red): every figure whole, the item column at least 8rem with no word broken inside it (D1253
// ①), the table scrolling inside itself, nothing overflowing, and ✦ open covering the page; then
// n4 in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type EnterpriseValuationContrast,
  ma32Contrasts,
  ma32EnterpriseValuation,
} from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  evTexts,
  expectBlockedReason,
  expectRuleBreak,
  expectValuation,
  field,
  fieldReason,
  fillMa32,
  valuationTable,
  withPanel,
} from "./enterprise-valuation-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".ev-table";
const sample = ma32EnterpriseValuation;
const { expected } = sample;

/** Steps 4–7 in Chinese: a, c, the rule break n4, then an empty ND. */
async function expectContrasts(page: Page) {
  await field(page, "wacc").fill("30");
  await field(page, "growthRate").fill("0");
  await expectValuation(page, "zh", ma32Contrasts.highWacc, "MA-32 a");
  await field(page, "netDebt").fill("-500");
  await expectValuation(page, "zh", ma32Contrasts.netAssets, "MA-32 c");
  await field(page, "growthRate").fill("30");
  await expectRuleBreak(page, "zh", "MA-32 n4");
  await field(page, "netDebt").fill("");
  assert.equal(await valuationTable(page, "zh").count(), 0, "MA-32 ND cleared: no result");
  const reason = fieldReason("zh", "missing", "netDebt");
  await expectBlockedReason(page, "zh", reason, "MA-32 ND cleared");
  await fillMa32(page, sample.inputs);
  await expectValuation(page, "zh", sample, "MA-32 back to the sample");
}

/** At 390 px, n4 (g 10): only the rule's text, and ✦ blocked as out of scope. */
async function expectNarrowRuleBreak(page: Page, language: Language) {
  const at = `MA-32 n4 ${language} at 390 px`;
  await field(page, "growthRate").fill("10");
  await expectRuleBreak(page, language, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n4. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, EnterpriseValuationContrast],
) {
  const at = `MA-32 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa32(page, witness.inputs);
    await expectValuation(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa32(page, sample.inputs);
    await expectNarrowRuleBreak(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-32. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = evTexts[language];
  await visible(page.getByRole("heading", { name: t["ev.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["ev.sample"], exact: true }).click();
  await expectValuation(page, language, sample, `MA-32 ${language}`);
}

/** Opens MA-32 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa32(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-32`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/enterprise-valuation"));
  await expectValuation(page, "en", sample, "MA-32");
  assert.ok(!page.url().includes("sample="), "MA-32: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [
      expected.terminalPresentValue,
      expected.forecastPresentValue,
      expected.entityValue,
      expected.equityValue,
    ];
    const quotes = [...amounts.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-32", quotes, evTexts.zh["ev.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma32Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma32Contrasts.w2]);
}

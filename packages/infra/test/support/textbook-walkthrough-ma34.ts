// FAMA-77 (D1311) MA-34, the lease-or-buy step of the management-accounting walk, by keyboard
// alone: "Open MA-34" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; the fifteen results r 6.00 to NAL 53,382.00. In Chinese, ✦ opened by
// Enter quotes NAL, PVL, PC, RC and AF and all three sentences; Esc returns focus to ✦. L → 245000
// (a) makes leasing not better; R → 400000 and L → 220000 (c) tax the gain with leasing still
// better; n → 9 (x) leaves only the rule's text and blocks ✦ as out of scope; n back to 6 with L
// cleared blocks ✦ naming the rent. At 390 px, w1 in Chinese (green) and w3 in English (red):
// every figure whole, the item column at least 8rem with no word broken inside it (D1253 ①), the
// tables scrolling inside themselves, nothing overflowing, and ✦ open covering the page; then n3
// (borrowingRate "8%") in each language. Every amount is written by `money()` (D1228), the rate
// and factors as calculated. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { type LeaseOrBuyContrast, ma34Contrasts, ma34LeaseOrBuy } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectLeaseOrBuy,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa34,
  lbTexts,
  withPanel,
} from "./lease-or-buy-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".lb-table";
const sample = ma34LeaseOrBuy;
const { inputs, expected } = sample;

/** Steps 3–6 in Chinese: a, c, x, then n back to 6 with L cleared. */
async function expectContrasts(page: Page) {
  await fillMa34(page, { annualRent: "245000" });
  await expectLeaseOrBuy(page, "zh", ma34Contrasts.higherRent, "MA-34 a");
  await fillMa34(page, { residualProceeds: "400000", annualRent: "220000" });
  await expectLeaseOrBuy(page, "zh", ma34Contrasts.gainLowerRent, "MA-34 c");
  await fillMa34(page, { ...inputs, leaseTerm: "9" });
  await expectRuleBreak(page, "zh", "MA-34 x");
  await fillMa34(page, { leaseTerm: "6", annualRent: "" });
  const reason = fieldReason("zh", "missing", "annualRent");
  await expectBlockedReason(page, "zh", reason, "MA-34 L cleared");
  await fillMa34(page, inputs);
  await expectLeaseOrBuy(page, "zh", sample, "MA-34 back to the sample");
}

/** At 390 px, n3 (borrowingRate "8%"): no result, and ✦ blocked naming the borrowing rate. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-34 n3 ${language} at 390 px`;
  await field(page, "borrowingRate").fill("8%");
  const reason = fieldReason(language, "fix", "borrowingRate");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, LeaseOrBuyContrast],
) {
  const at = `MA-34 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa34(page, witness.inputs);
    await expectLeaseOrBuy(page, language, witness, at);
    await expectItemLayout(page, TABLE, 3, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa34(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-34. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = lbTexts[language];
  await visible(page.getByRole("heading", { name: t["lb.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["lb.sample"], exact: true }).click();
  await expectLeaseOrBuy(page, language, sample, `MA-34 ${language}`);
}

/** Opens MA-34 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa34(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-34`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/lease-or-buy"));
  await expectLeaseOrBuy(page, "en", sample, "MA-34");
  assert.ok(!page.url().includes("sample="), "MA-34: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [
      expected.netAdvantageOfLeasing,
      expected.pvAfterTaxRent,
      expected.netCostOfBuying,
      expected.afterTaxResidual,
    ];
    const quotes = [...amounts.map(money), expected.annuityFactor, ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-34", quotes, lbTexts.zh["lb.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma34Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w3", ma34Contrasts.w3]);
}

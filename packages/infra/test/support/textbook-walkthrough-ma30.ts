// FAMA-71 (D1285) MA-30, the bond-valuation step of the management-accounting walk, by keyboard
// alone: "Open MA-30" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; I 80.00, PVI 303.26, PVM 620.92, V 924.18, P 920.00 and D 4.18. In
// Chinese, ✦ opened by Enter quotes V, D and PVM and both claim sentences; Esc returns focus to ✦.
// r → 8 (a) values the bond at par, r → 6 with P → 1,100 (b) at a premium and not worth buying,
// and clearing M leaves no result and blocks ✦ naming the face value. At 390 px, w1 in Chinese
// (green) and w2 in English (red): every figure whole, the item column at least 8rem with no word
// broken inside it (D1253 ①), the table scrolling inside itself, nothing overflowing, and ✦ open
// covering the page; then n3 (n 5.5) in each language, its reason the same in ✦'s title and the
// page's note. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { type BondValuationContrast, ma30BondValuation, ma30Contrasts } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  bvTexts,
  claimSentences,
  expectBlockedReason,
  expectValuation,
  field,
  fieldReason,
  fillMa30,
  valuationTable,
  withPanel,
} from "./bond-valuation-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".bv-table";
const sample = ma30BondValuation;
const { expected } = sample;

/** Steps 4–6 in Chinese: a at par, b at a premium and not worth buying, then an empty M. */
async function expectContrasts(page: Page) {
  await field(page, "discountRate").fill("8");
  await expectValuation(page, "zh", ma30Contrasts.par, "MA-30 a");
  await fillMa30(page, ma30Contrasts.premium.inputs);
  await expectValuation(page, "zh", ma30Contrasts.premium, "MA-30 b");
  await field(page, "faceValue").fill("");
  assert.equal(await valuationTable(page, "zh").count(), 0, "MA-30 M cleared: no result");
  const reason = fieldReason("zh", "missing", "faceValue");
  await expectBlockedReason(page, "zh", reason, "MA-30 M cleared");
  await fillMa30(page, sample.inputs);
  await expectValuation(page, "zh", sample, "MA-30 back to the sample");
}

/** At 390 px, n3 (n 5.5): no table, and ✦'s title and the note name the term. */
async function expectNarrowBlocked(page: Page, language: Language) {
  const at = `MA-30 n3 ${language} at 390 px`;
  await field(page, "years").fill("5.5");
  assert.equal(await valuationTable(page, language).count(), 0, `${at}: no table`);
  await expectBlockedReason(page, language, fieldReason(language, "fix", "years"), at);
  await expectNoOverflow(page, at);
  await field(page, "years").fill(sample.inputs.years);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, BondValuationContrast],
) {
  const at = `MA-30 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa30(page, witness.inputs);
    await expectValuation(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await expectNarrowBlocked(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-30. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = bvTexts[language];
  await visible(page.getByRole("heading", { name: t["bv.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["bv.sample"], exact: true }).click();
  await expectValuation(page, language, sample, `MA-30 ${language}`);
}

/** Opens MA-30 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa30(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-30`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/bond-valuation"));
  await expectValuation(page, "en", sample, "MA-30");
  assert.ok(!page.url().includes("sample="), "MA-30: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [expected.bondValue, expected.valueLessPrice, expected.principalPresentValue];
    const quotes = [...amounts.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-30", quotes, bvTexts.zh["bv.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma30Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma30Contrasts.w2]);
}

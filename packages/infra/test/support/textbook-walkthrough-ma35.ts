// FAMA-78 (D1312) MA-35, the option-valuation step of the management-accounting walk, by keyboard
// alone: "Open MA-35" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; the eleven results Su 75.00 to TV 6.45. In Chinese, ✦ opened by Enter
// quotes C, B, H, p and P and all three sentences; Esc returns focus to ✦. K → 40 (a) puts the
// call in the money; r → 0 (b) leaves it no time value; r → 25 (x) leaves only the rule's text and
// blocks ✦ as out of scope; r back to 3 and K cleared blocks ✦ naming the strike. At 390 px, w1 in
// Chinese (green) and w2 in English (red): every figure whole, the item column at least 8rem with
// no word broken inside it (D1253 ①), the tables scrolling inside themselves, nothing overflowing,
// and ✦ open covering the page; then n3 (K "62%") in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  ma35Contrasts,
  ma35OptionValuation,
  type OptionValuationContrast,
} from "@erp/core/textbook";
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
  fillMa35,
  ovTexts,
  withPanel,
} from "./option-valuation-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".ov-table";
const sample = ma35OptionValuation;
const { inputs, expected } = sample;

/** Steps 4–7 in Chinese: a, b, x, then r back to 3 and an empty K. */
async function expectContrasts(page: Page) {
  await fillMa35(page, { strikePrice: "40" });
  await expectValuation(page, "zh", ma35Contrasts.inTheMoney, "MA-35 a");
  await fillMa35(page, { riskFreeRate: "0" });
  await expectValuation(page, "zh", ma35Contrasts.noTimeValue, "MA-35 b");
  await fillMa35(page, { riskFreeRate: "25" });
  await expectRuleBreak(page, "zh", "MA-35 x");
  await fillMa35(page, { riskFreeRate: "3", strikePrice: "" });
  const reason = fieldReason("zh", "missing", "strikePrice");
  await expectBlockedReason(page, "zh", reason, "MA-35 K cleared");
  await fillMa35(page, inputs);
  await expectValuation(page, "zh", sample, "MA-35 back to the sample");
}

/** At 390 px, n3 (K "62%"): no result, and ✦ blocked naming the strike. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-35 n3 ${language} at 390 px`;
  await field(page, "strikePrice").fill("62%");
  const reason = fieldReason(language, "fix", "strikePrice");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, OptionValuationContrast],
) {
  const at = `MA-35 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa35(page, witness.inputs);
    await expectValuation(page, language, witness, at);
    await expectItemLayout(page, TABLE, 3, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa35(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-35. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = ovTexts[language];
  await visible(page.getByRole("heading", { name: t["ov.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["ov.sample"], exact: true }).click();
  await expectValuation(page, language, sample, `MA-35 ${language}`);
}

/** Opens MA-35 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa35(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-35`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/option-valuation"));
  await expectValuation(page, "en", sample, "MA-35");
  assert.ok(!page.url().includes("sample="), "MA-35: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [expected.callValue, expected.borrowing, expected.putValue].map(money);
    const quotes = [
      ...amounts,
      expected.hedgeRatio,
      expected.upProbability,
      ...claimSentences("zh", sample),
    ];
    await interpretStatements(page, writes, "MA-35", quotes, ovTexts.zh["ov.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma35Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma35Contrasts.w2]);
}

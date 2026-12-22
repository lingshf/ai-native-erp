// FAMA-81 (D1319) MA-37, the short-term financing step of the management-accounting walk, by
// keyboard alone: "Open MA-37" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; C 36.73, U 80.00 and E 15.00. In Chinese, ✦ opened by Enter
// quotes C, E and both sentences; Esc returns focus to ✦. d → 1 and N → 60 (a) forgo the
// discount; from the sample, N 10 (e) leaves only the rule's text and blocks ✦ as out of scope;
// from the sample, k cleared blocks ✦ naming the compensating balance. At 390 px, w1 in Chinese
// (green) and w2 in English (red): every figure whole, the item column at least 8rem with no word
// broken inside it (D1253 ①), the table scrolling inside itself, nothing overflowing, and ✦ open
// covering the page; then n3 (r "12%") in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  ma37Contrasts,
  ma37ShortTermFinancing,
  type ShortTermFinancingContrast,
} from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectComparison,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa37,
  sampleButton,
  stfTexts,
  withPanel,
} from "./short-term-financing-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".stf-table";
const sample = ma37ShortTermFinancing;
const { inputs, expected } = sample;

/** Steps 4–6 in Chinese: a, then e and an empty k, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa37(page, { discountRate: "1", creditDays: "60" });
  await expectComparison(page, "zh", ma37Contrasts.forgo, "MA-37 a");
  await activate(page, sampleButton(page, "zh"));
  await fillMa37(page, { creditDays: "10" });
  await expectRuleBreak(page, "zh", "MA-37 e");
  await activate(page, sampleButton(page, "zh"));
  await fillMa37(page, { compensatingBalance: "" });
  const reason = fieldReason("zh", "missing", "compensatingBalance");
  await expectBlockedReason(page, "zh", reason, "MA-37 k cleared");
  await fillMa37(page, inputs);
  await expectComparison(page, "zh", sample, "MA-37 back to the sample");
}

/** At 390 px, n3 (r "12%"): no result, and ✦ blocked naming the loan rate. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-37 n3 ${language} at 390 px`;
  await field(page, "loanRate").fill("12%");
  const reason = fieldReason(language, "fix", "loanRate");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, ShortTermFinancingContrast],
) {
  const at = `MA-37 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa37(page, witness.inputs);
    await expectComparison(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa37(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-37. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = stfTexts[language];
  await visible(page.getByRole("heading", { name: t["stf.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectComparison(page, language, sample, `MA-37 ${language}`);
}

/** Opens MA-37 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa37(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-37`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/short-term-financing"));
  await expectComparison(page, "en", sample, "MA-37");
  assert.ok(!page.url().includes("sample="), "MA-37: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const rates = [expected.forgoCost, expected.effectiveLoanRate];
    const quotes = [...rates.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-37", quotes, stfTexts.zh["stf.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma37Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma37Contrasts.w2]);
}

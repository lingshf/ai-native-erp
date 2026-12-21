// FAMA-80 (D1316) MA-36, the sustainable-growth step of the management-accounting walk, by
// keyboard alone: "Open MA-36" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; ROE 20.00, g 8.70 and the required retention 53.57. In
// Chinese, ✦ opened by Enter quotes the three rates and both sentences; Esc returns focus to ✦.
// gp → 8 (a) is within; gp → 50 (b) cannot be closed by retention; from the sample, PM 50 and
// b 100 (f) leave only the rule's text and block ✦ as out of scope; from the sample, b cleared
// blocks ✦ naming retention. At 390 px, w1 in Chinese (green) and w2 in English (red): every
// figure whole, the item column at least 8rem with no word broken inside it (D1253 ①), the table
// scrolling inside itself, nothing overflowing, and ✦ open covering the page; then n3 (b "40%")
// in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  ma36Contrasts,
  ma36SustainableGrowth,
  type SustainableGrowthContrast,
} from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectGrowth,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa36,
  sampleButton,
  sgTexts,
  withPanel,
} from "./sustainable-growth-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".sg-table";
const sample = ma36SustainableGrowth;
const { inputs, expected } = sample;

/** Steps 4–7 in Chinese: a, b, then f and an empty b, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa36(page, { plannedGrowth: "8" });
  await expectGrowth(page, "zh", ma36Contrasts.within, "MA-36 a");
  await fillMa36(page, { plannedGrowth: "50" });
  await expectGrowth(page, "zh", ma36Contrasts.cannotClose, "MA-36 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa36(page, { profitMargin: "50", retentionRatio: "100" });
  await expectRuleBreak(page, "zh", "MA-36 f");
  await activate(page, sampleButton(page, "zh"));
  await fillMa36(page, { retentionRatio: "" });
  const reason = fieldReason("zh", "missing", "retentionRatio");
  await expectBlockedReason(page, "zh", reason, "MA-36 b cleared");
  await fillMa36(page, inputs);
  await expectGrowth(page, "zh", sample, "MA-36 back to the sample");
}

/** At 390 px, n3 (b "40%"): no result, and ✦ blocked naming retention. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-36 n3 ${language} at 390 px`;
  await field(page, "retentionRatio").fill("40%");
  const reason = fieldReason(language, "fix", "retentionRatio");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, SustainableGrowthContrast],
) {
  const at = `MA-36 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa36(page, witness.inputs);
    await expectGrowth(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa36(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-36. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = sgTexts[language];
  await visible(page.getByRole("heading", { name: t["sg.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectGrowth(page, language, sample, `MA-36 ${language}`);
}

/** Opens MA-36 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa36(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-36`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/sustainable-growth"));
  await expectGrowth(page, "en", sample, "MA-36");
  assert.ok(!page.url().includes("sample="), "MA-36: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const rates = [expected.returnOnEquity, expected.sustainableGrowth, expected.requiredRetention];
    const quotes = [...rates.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-36", quotes, sgTexts.zh["sg.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma36Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma36Contrasts.w2]);
}

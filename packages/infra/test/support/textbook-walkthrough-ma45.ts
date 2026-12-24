// FAMA-97 (D1362) MA-45, the unequal-life projects step of the management-accounting walk, by
// keyboard alone: "Open MA-45" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; the common period is 6 years and the table matches the sample,
// project A's equivalent annuity 4,788.52 above B's 3,262.82. In Chinese, ✦ opened by Enter quotes
// 11,908.34, 14,210.43, 4,788.52, 3,262.82 and 20,855.25 and the answer's sentences; Esc returns
// focus to ✦. IB 140,000 (b) makes B the choice; from the sample, nB 3 (x1) leaves only the rule's
// text and blocks ✦ as out of scope; from the sample, IA cleared blocks ✦ naming it. At 390 px, w
// and the sample in Chinese (green), then w″ and the sample in English (red): every figure whole,
// the item column at least 8rem with no word broken inside it (D1253 ①), the sample's table
// unscrolled and w's and w″'s scrolling only inside their scroll-hint frame (D1344), the page never
// overflowing, and ✦ open covering the page; then n3 (nA "3.5") in each language. Nothing is
// written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma45Contrasts, ma45UnequalLifeProjects } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { withStarPanel } from "./interpret-panel-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTableFrame,
  fieldReason,
  fillMa45,
  type Ma45Case,
  opener,
  sampleButton,
  ulpTexts,
} from "./unequal-life-projects-gui.ts";

const NARROW = 390;
const TABLE = ".ulp-table";
const sample = ma45UnequalLifeProjects;
const { inputs, expected } = sample;

/** Steps 4–6 in Chinese: b, then x1 and IA cleared, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa45(page, { investmentB: "140000" });
  await expectResult(page, "zh", ma45Contrasts.agreesB, "MA-45 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa45(page, { lifeB: "3" });
  await expectRuleBreak(page, "zh", "same_life", "MA-45 x1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa45(page, { investmentA: "" });
  const reason = fieldReason("zh", "missing", "investmentA");
  await expectBlockedReason(page, "zh", reason, "MA-45 IA cleared");
  await fillMa45(page, inputs);
  await expectResult(page, "zh", sample, "MA-45 back to the sample");
}

/** At 390 px, n3 (nA "3.5"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const n3 = `MA-45 n3 ${language} at 390 px`;
  await fillMa45(page, { lifeA: "3.5" });
  const reason = fieldReason(language, "fix", "lifeA");
  await expectBlockedReason(page, language, reason, n3);
  await expectNoOverflow(page, n3);
}

type Witness = [name: string, contrast: Ma45Case, extremes: boolean];
/** w in Chinese and w″ in English, each followed by the sample. */
const witnesses: Readonly<Record<Language, readonly Witness[]>> = {
  zh: [
    ["w", ma45Contrasts.widestPeriod, true],
    ["sample", sample, false],
  ],
  en: [
    ["w″", ma45Contrasts.widestAmount, true],
    ["sample", sample, false],
  ],
};

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(
  page: Page,
  language: Language,
  [name, witness, extremes]: Witness,
) {
  const at = `MA-45 ${name} ${language}`;
  await fillMa45(page, witness.inputs);
  await expectResult(page, language, witness, at);
  await expectItemLayout(page, TABLE, 1, at);
  await expectTableFrame(page, at, extremes);
  await expectNoOverflow(page, `${at} at 390 px`);
  return at;
}

/** At 390 px, the language's witnesses; ✦ open covers the page; then n3. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    let at = "";
    for (const witness of witnesses[language])
      at = await expectWitnessLayout(page, language, witness);
    const star = opener(page, language);
    await withStarPanel(page, writes, star, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa45(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-45. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = ulpTexts[language];
  await visible(page.getByRole("heading", { name: t["ulp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-45 ${language}`);
}

/** Opens MA-45 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa45(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-45`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/unequal-life-projects"));
  await expectResult(page, "en", sample, "MA-45");
  assert.ok(!page.url().includes("sample="), "MA-45: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const { projectA, projectB } = expected;
    // D1228: every quoted figure here is money with two places, none negative.
    const figures = [
      projectA.netPresentValue,
      projectB.netPresentValue,
      projectA.equivalentAnnuity,
      projectB.equivalentAnnuity,
      projectA.commonPeriodValue,
    ].map(money);
    const quotes = [...figures, ...answerSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-45", quotes, ulpTexts.zh["ulp.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh");
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en");
}

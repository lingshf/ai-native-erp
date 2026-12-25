// FAMA-99 (D1365) MA-46, the capital structure decision step of the management-accounting walk, by
// keyboard alone: "Open MA-46" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; the after-tax EBIT is 3,750,000.00 and the three plan tables
// match the sample, plan 2 worth the most. In Chinese, ✦ opened by Enter quotes 34,722,222.22,
// 38,125,000.00, 37,045,454.55 and 3,402,777.78 and the answer's sentences; Esc returns focus to
// ✦. β3 1.50 (b) makes plan 3 the choice; from the sample, Rm 6 (x1) leaves only the rule's text
// and blocks ✦ as out of scope; from the sample, EBIT cleared blocks ✦ naming it. At 390 px, w and
// the sample in Chinese (green), then w and the sample in English (red): every figure whole, the
// item column at least 8rem with no word broken inside it (D1253 ①), the sample's tables
// unscrolled and w's scrolling only inside their scroll-hint frames (D1344), the page never
// overflowing, and ✦ open covering the page; then n3 (T "25%") in each language. Nothing is
// written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma46CapitalStructure, ma46Contrasts } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  answerSentences,
  csdTexts,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTableFrames,
  fieldReason,
  fillMa46,
  type Ma46Case,
  opener,
  sampleButton,
} from "./capital-structure-gui.ts";
import { withStarPanel } from "./interpret-panel-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".csd-table";
const sample = ma46CapitalStructure;
const { inputs, expected } = sample;

/** Steps 4–6 in Chinese: b, then x1 and EBIT cleared, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa46(page, { beta3: "1.50" });
  await expectResult(page, "zh", ma46Contrasts.mostDebtBest, "MA-46 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa46(page, { marketReturn: "6" });
  await expectRuleBreak(page, "zh", "market_not_above_risk_free", "MA-46 x1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa46(page, { ebit: "" });
  const reason = fieldReason("zh", "missing", "ebit");
  await expectBlockedReason(page, "zh", reason, "MA-46 EBIT cleared");
  await fillMa46(page, inputs);
  await expectResult(page, "zh", sample, "MA-46 back to the sample");
}

/** At 390 px, n3 (T "25%"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const n3 = `MA-46 n3 ${language} at 390 px`;
  await fillMa46(page, { taxRate: "25%" });
  const reason = fieldReason(language, "fix", "taxRate");
  await expectBlockedReason(page, language, reason, n3);
  await expectNoOverflow(page, n3);
}

type Witness = [name: string, contrast: Ma46Case, extremes: boolean];
/** w, then the sample, in each language. */
const witnesses: readonly Witness[] = [
  ["w", ma46Contrasts.widest, true],
  ["sample", sample, false],
];

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(
  page: Page,
  language: Language,
  [name, witness, extremes]: Witness,
) {
  const at = `MA-46 ${name} ${language}`;
  await fillMa46(page, witness.inputs);
  await expectResult(page, language, witness, at);
  await expectItemLayout(page, TABLE, 3, at);
  await expectTableFrames(page, at, extremes);
  await expectNoOverflow(page, `${at} at 390 px`);
  return at;
}

/** At 390 px, the witnesses; ✦ open covers the page; then n3. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    let at = "";
    for (const witness of witnesses) at = await expectWitnessLayout(page, language, witness);
    const star = opener(page, language);
    await withStarPanel(page, writes, star, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa46(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-46. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = csdTexts[language];
  await visible(page.getByRole("heading", { name: t["csd.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-46 ${language}`);
}

/** Opens MA-46 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa46(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-46`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/capital-structure"));
  await expectResult(page, "en", sample, "MA-46");
  assert.ok(!page.url().includes("sample="), "MA-46: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const { plan1, plan2, plan3, leverageGain } = expected;
    // D1228: every quoted figure here is money with two places, none negative.
    const figures = [
      plan1.enterpriseValue,
      plan2.enterpriseValue,
      plan3.enterpriseValue,
      leverageGain,
    ].map(money);
    const quotes = [...figures, ...answerSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-46", quotes, csdTexts.zh["csd.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh");
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en");
}

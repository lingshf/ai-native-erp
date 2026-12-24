// FAMA-95 (D1353) MA-44, the gradual supply and make-or-buy step of the management-accounting
// walk, by keyboard alone: "Open MA-44" in the companies list opens by Tab and Enter, fills the
// sample and leaves no `sample` in the address; the make / buy table matches the sample, making
// cheaper at 12,240.00 against 14,640.00. In Chinese, ✦ opened by Enter quotes 3,000.00, 60.00,
// 1,440.00, 12,240.00, 300.00, 240.00 and 14,640.00 and the three sentences; Esc returns focus to
// ✦. Km 5400 (b) makes buying cheaper; from the sample, daily output 10 (x1) leaves only the rule's
// text and blocks ✦ as out of scope; from the sample, the annual demand cleared blocks ✦ naming it.
// At 390 px, w and the sample in Chinese (green), then w2 and the sample in English (red): every
// figure whole, the item column at least 8rem with no word broken inside it (D1253 ①), the
// sample's table unscrolled and w's and w2's scrolling only inside their scroll-hint frame
// (D1344), the page never overflowing, and ✦ open covering the page; then n3 (annual demand
// "3600.5") in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma44Contrasts, ma44GradualSupply } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTableFrame,
  fieldReason,
  fillMa44,
  gsTexts,
  type Ma44Case,
  opener,
  sampleButton,
  shown,
} from "./gradual-supply-gui.ts";
import { withStarPanel } from "./interpret-panel-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".gs-table";
const sample = ma44GradualSupply;
const { inputs, expected } = sample;

/** Steps 4–6 in Chinese: b, then x1 and the demand cleared, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa44(page, { setupCost: "5400" });
  await expectResult(page, "zh", ma44Contrasts.highSetup, "MA-44 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa44(page, { dailyOutput: "10" });
  await expectRuleBreak(page, "zh", "output_not_above_usage", "MA-44 x1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa44(page, { annualDemand: "" });
  const reason = fieldReason("zh", "missing", "annualDemand");
  await expectBlockedReason(page, "zh", reason, "MA-44 demand cleared");
  await fillMa44(page, inputs);
  await expectResult(page, "zh", sample, "MA-44 back to the sample");
}

/** At 390 px, n3 (annual demand "3600.5"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const n3 = `MA-44 n3 ${language} at 390 px`;
  await fillMa44(page, { annualDemand: "3600.5" });
  const reason = fieldReason(language, "fix", "annualDemand");
  await expectBlockedReason(page, language, reason, n3);
  await expectNoOverflow(page, n3);
}

type Witness = [name: string, contrast: Ma44Case, extremes: boolean];
/** w in Chinese and w2 in English, each followed by the sample. */
const witnesses: Readonly<Record<Language, readonly Witness[]>> = {
  zh: [
    ["w", ma44Contrasts.widestLot, true],
    ["sample", sample, false],
  ],
  en: [
    ["w2", ma44Contrasts.widestCost, true],
    ["sample", sample, false],
  ],
};

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(
  page: Page,
  language: Language,
  [name, witness, extremes]: Witness,
) {
  const at = `MA-44 ${name} ${language}`;
  await fillMa44(page, witness.inputs);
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
    await fillMa44(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-44. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = gsTexts[language];
  await visible(page.getByRole("heading", { name: t["gs.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-44 ${language}`);
}

/** Opens MA-44 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa44(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-44`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/gradual-supply"));
  await expectResult(page, "en", sample, "MA-44");
  assert.ok(!page.url().includes("sample="), "MA-44: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const { make, buy } = expected;
    const figures = [
      make.lot,
      make.deliveryDays,
      make.inventoryCost,
      make.totalCost,
      buy.lot,
      buy.inventoryCost,
      buy.totalCost,
    ].map(shown);
    const quotes = [...figures, ...answerSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-44", quotes, gsTexts.zh["gs.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh");
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en");
}

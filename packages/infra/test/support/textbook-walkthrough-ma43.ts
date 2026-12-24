// FAMA-93 (D1348) MA-43, the safety stock step of the management-accounting walk, by keyboard
// alone: "Open MA-43" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; both tables match the sample, 10.00 of safety stock lowest at 54.00.
// In Chinese, ✦ opened by Enter quotes 100.00, 110.00, 24.00, 30.00, 54.00, 10.00 and 0.50 and
// the three sentences; Esc returns focus to ✦. Ku 40 (b) leaves no stockout; from the sample, Ku 1
// (t) ties and shows the tie footnote; from the sample, probability 5 at 4.99 (x1) leaves only the
// rule's text and blocks ✦ as out of scope; from the sample, the orders cleared block ✦ naming
// them. At 390 px, w and the sample in Chinese (green), then in English (red): every figure whole,
// the item column at least 8rem with no word broken inside it (D1253 ①), the sample's tables
// unscrolled and w's scrolling only inside their scroll-hint frames (D1344), the page never
// overflowing, and ✦ open covering the page; then n3 (demand 1 "80.5") in each language. Nothing
// is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma43Contrasts, ma43SafetyStock } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { withStarPanel } from "./interpret-panel-gui.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTableFrames,
  fieldReason,
  fillMa43,
  type Ma43Case,
  opener,
  sampleButton,
  shown,
  ssTexts,
} from "./safety-stock-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".ss-table";
const sample = ma43SafetyStock;
const { inputs, expected } = sample;

/** Steps 4–7 in Chinese: b, then t, x1 and empty orders, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa43(page, { stockoutCostPerUnit: "40" });
  await expectResult(page, "zh", ma43Contrasts.costlyStockout, "MA-43 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa43(page, { stockoutCostPerUnit: "1" });
  await expectResult(page, "zh", ma43Contrasts.tie, "MA-43 t");
  await activate(page, sampleButton(page, "zh"));
  await fillMa43(page, { probability5: "4.99" });
  await expectRuleBreak(page, "zh", "probability_sum", "MA-43 x1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa43(page, { ordersPerYear: "" });
  const reason = fieldReason("zh", "missing", "ordersPerYear");
  await expectBlockedReason(page, "zh", reason, "MA-43 orders cleared");
  await fillMa43(page, inputs);
  await expectResult(page, "zh", sample, "MA-43 back to the sample");
}

/** At 390 px, n3 (demand 1 "80.5"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const n3 = `MA-43 n3 ${language} at 390 px`;
  await fillMa43(page, { demand1: "80.5" });
  const reason = fieldReason(language, "fix", "demand1");
  await expectBlockedReason(page, language, reason, n3);
  await expectNoOverflow(page, n3);
}

type Witness = [name: string, contrast: Ma43Case, extremes: boolean];
const witnesses: readonly Witness[] = [
  ["w", ma43Contrasts.widest, true],
  ["sample", sample, false],
];

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(
  page: Page,
  language: Language,
  [name, witness, extremes]: Witness,
) {
  const at = `MA-43 ${name} ${language}`;
  await fillMa43(page, witness.inputs);
  await expectResult(page, language, witness, at);
  await expectItemLayout(page, TABLE, 2, at);
  await expectTableFrames(page, at, extremes);
  await expectNoOverflow(page, `${at} at 390 px`);
  return at;
}

/** At 390 px, w then the sample in the page's language; ✦ open covers the page; then n3. */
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
    await fillMa43(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-43. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = ssTexts[language];
  await visible(page.getByRole("heading", { name: t["ss.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-43 ${language}`);
}

/** Opens MA-43 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa43(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-43`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/safety-stock"));
  await expectResult(page, "en", sample, "MA-43");
  assert.ok(!page.url().includes("sample="), "MA-43: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const { lowest } = expected;
    const figures = [
      expected.meanDemand,
      lowest.reorderPoint,
      lowest.stockoutCost,
      lowest.carryingCost,
      lowest.totalCost,
      lowest.safetyStock,
      lowest.expectedShortage,
    ].map(shown);
    const quotes = [...figures, ...answerSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-43", quotes, ssTexts.zh["ss.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh");
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en");
}

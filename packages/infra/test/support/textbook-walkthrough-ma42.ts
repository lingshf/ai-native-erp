// FAMA-91 (D1341) MA-42, the working capital financing step of the management-accounting walk, by
// keyboard alone: "Open MA-42" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; both tables match the sample, ratios 1.25 / 0.50 and
// temporary debt 0.00 / 2,500,000.00 among them. In Chinese, ✦ opened by Enter quotes
// 7,500,000.00, 1.25, 0.50, 500,000.00 and 2,500,000.00 and the three sentences; Esc returns focus
// to ✦. EQ 3000000 (b) turns the strategy aggressive; from the sample, VCA 500000 (c) needs no
// peak borrowing; from the sample, LA 7500000.01 (x1) leaves only the rule's text and blocks ✦ as
// out of scope; from the sample, EQ cleared blocks ✦ naming it. At 390 px, w and the sample in
// Chinese (green), w2 and the sample in English (red): every figure whole, the item column at least
// 8rem with no word broken inside it (D1253 ①), the sample's tables unscrolled and w's and w2's
// scrolling only inside their scroll-hint frames (D1344), the page never overflowing, and
// ✦ open covering the page; then n4 (VCA "1.234") in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma42Contrasts, ma42WorkingCapitalFinancing } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTableFrames,
  fieldReason,
  fillMa42,
  type Ma42Case,
  sampleButton,
  shown,
  wcfTexts,
  withPanel,
} from "./working-capital-financing-gui.ts";

const NARROW = 390;
const TABLE = ".wcf-table";
const sample = ma42WorkingCapitalFinancing;
const { inputs, expected } = sample;

/** Steps 4–7 in Chinese: b, then c, x1 and an empty EQ, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa42(page, { equity: "3000000" });
  await expectResult(page, "zh", ma42Contrasts.aggressive, "MA-42 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa42(page, { volatileCurrentAssets: "500000" });
  await expectResult(page, "zh", ma42Contrasts.noPeakBorrowing, "MA-42 c");
  await activate(page, sampleButton(page, "zh"));
  await fillMa42(page, { longTermAssets: "7500000.01" });
  await expectRuleBreak(page, "zh", "long_term_assets_not_covered", "MA-42 x1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa42(page, { equity: "" });
  const reason = fieldReason("zh", "missing", "equity");
  await expectBlockedReason(page, "zh", reason, "MA-42 EQ cleared");
  await fillMa42(page, inputs);
  await expectResult(page, "zh", sample, "MA-42 back to the sample");
}

/** At 390 px, n4 (VCA "1.234"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const n4 = `MA-42 n4 ${language} at 390 px`;
  await fillMa42(page, { volatileCurrentAssets: "1.234" });
  const reason = fieldReason(language, "fix", "volatileCurrentAssets");
  await expectBlockedReason(page, language, reason, n4);
  await expectNoOverflow(page, n4);
}

type Witness = [name: string, contrast: Ma42Case, extremes: boolean];

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(
  page: Page,
  language: Language,
  [name, witness, extremes]: Witness,
) {
  const at = `MA-42 ${name} ${language}`;
  await fillMa42(page, witness.inputs);
  await expectResult(page, language, witness, at);
  await expectItemLayout(page, TABLE, 2, at);
  await expectTableFrames(page, at, extremes);
  await expectNoOverflow(page, `${at} at 390 px`);
  return at;
}

/** At 390 px, each witness in the page's language; ✦ open on the last covers the page; then n4. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  witnesses: readonly Witness[],
) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    let at = "";
    for (const witness of witnesses) at = await expectWitnessLayout(page, language, witness);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa42(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-42. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = wcfTexts[language];
  await visible(page.getByRole("heading", { name: t["wcf.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-42 ${language}`);
}

/** Opens MA-42 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa42(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-42`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/working-capital-financing"));
  await expectResult(page, "en", sample, "MA-42");
  assert.ok(!page.url().includes("sample="), "MA-42: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const figures = [
      shown(expected.longTermSources),
      shown(expected.trough.ratio),
      shown(expected.peak.ratio),
      shown(expected.trough.idleFunds),
      shown(expected.peak.temporaryDebt),
    ];
    const quotes = [...figures, ...answerSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-42", quotes, wcfTexts.zh["wcf.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", [
      ["w", ma42Contrasts.widest, true],
      ["sample", sample, false],
    ]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", [
    ["w2", ma42Contrasts.widestDebt, true],
    ["sample", sample, false],
  ]);
}

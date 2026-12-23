// FAMA-85 (D1327) MA-39, the convertible bond financing step of the management-accounting walk, by
// keyboard alone: "Open MA-39" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; year 8's PB 966.20, CV and FV 1,402.59, Ic 100.00, IRR 13.14
// and kp 20.00. In Chinese, ✦ opened by Enter quotes FV, IRR, kp and the three sentences; Esc
// returns focus to ✦. g → 2 (b) is redeemed below the range; from the sample, R 80 (c) converts
// above it; from the sample, k 10 (k10) has eleven year rows; from the sample, n 5 (r1) leaves only
// the rule's text and blocks ✦ as out of scope; from the sample, R cleared blocks ✦ naming the
// conversion ratio. At 390 px, the sample first with its year table shown whole (S82 ④, B36:
// headers wrap between words, nothing to scroll sideways); then wC in Chinese (green), wC and k10
// in English (red): every figure whole, the financing table's item column at least 8rem with no
// word broken inside it (D1253 ①; the year table's year numbers are exempt, D1333), both tables
// scrolling inside themselves, nothing overflowing, and ✦ open covering the page; then n3 (c "10%")
// in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type ConvertibleBondContrast,
  ma39Contrasts,
  ma39ConvertibleBond,
} from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay, expectTableContained } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  cvbTexts,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa39,
  sampleButton,
  withPanel,
} from "./convertible-bond-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { convertibleBondResult, wC } from "./demo-answer-cases-convertible-bond.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { brokenWords, expectTableFits } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const YEARS = ".cvb-years";
const FINANCING = `.cvb-table:not(${YEARS})`;
const sample = ma39ConvertibleBond;
const { inputs, expected } = sample;
const years = [...sample.years];
/** wC, the widest conversion value, as a contrast the GUI helpers read. */
const widest: ConvertibleBondContrast = {
  inputs: wC,
  expected: { status: "calculated", ...convertibleBondResult(wC) },
};

/** Steps 4–6 in Chinese: b, then c, k10, r1 and an empty R, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa39(page, { growthRate: "2" });
  await expectResult(page, "zh", { contrast: ma39Contrasts.redeemed }, "MA-39 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa39(page, { conversionRatio: "80" });
  await expectResult(page, "zh", { contrast: ma39Contrasts.doubleRatio }, "MA-39 c");
  await activate(page, sampleButton(page, "zh"));
  await fillMa39(page, { callYear: "10" });
  await expectResult(page, "zh", { contrast: ma39Contrasts.atMaturity }, "MA-39 k10");
  await activate(page, sampleButton(page, "zh"));
  await fillMa39(page, { term: "5" });
  await expectRuleBreak(page, "zh", "call_after_term", "MA-39 r1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa39(page, { conversionRatio: "" });
  const reason = fieldReason("zh", "missing", "conversionRatio");
  await expectBlockedReason(page, "zh", reason, "MA-39 R cleared");
  await fillMa39(page, inputs);
  await expectResult(page, "zh", { contrast: sample, years }, "MA-39 back to the sample");
}

/** At 390 px, n3 (c "10%"): no result, and ✦ blocked naming the coupon rate. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-39 n3 ${language} at 390 px`;
  await field(page, "couponRate").fill("10%");
  const reason = fieldReason(language, "fix", "couponRate");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/**
 * D1333: the item column (D1253 ①) only in the financing table; the year table, headed by year
 * numbers, keeps its figures and header words whole and stays inside itself.
 */
async function expectTablesLayout(page: Page, at: string) {
  await expectItemLayout(page, FINANCING, 1, at);
  const years = await brokenWords(page, YEARS);
  assert.deepEqual(years, { tables: 1, broken: [] }, `${at}: year table words kept on one line`);
  await expectTableContained(page, page.locator(YEARS), at);
}

type Witness = [name: string, contrast: ConvertibleBondContrast];

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(page: Page, language: Language, [name, witness]: Witness) {
  const at = `MA-39 ${name} ${language}`;
  await fillMa39(page, witness.inputs);
  await expectResult(page, language, { contrast: witness }, at);
  await expectTablesLayout(page, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  return at;
}

/** At 390 px, the sample laid out like a witness, its year table fitting without a scroll. */
async function expectSampleFits(page: Page, language: Language) {
  const at = `MA-39 sample ${language} at 390 px`;
  await fillMa39(page, inputs);
  await expectResult(page, language, { contrast: sample, years }, at);
  await expectTablesLayout(page, at);
  await expectTableFits(page.locator(YEARS), `${at} year table`);
}

/**
 * At 390 px, the sample, then each witness in the page's language; ✦ open on the last covers the
 * page; then n3.
 */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  witnesses: readonly Witness[],
) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await expectSampleFits(page, language);
    let at = "";
    for (const witness of witnesses) at = await expectWitnessLayout(page, language, witness);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa39(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-39. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = cvbTexts[language];
  await visible(page.getByRole("heading", { name: t["cvb.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, { contrast: sample, years }, `MA-39 ${language}`);
}

/** Opens MA-39 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa39(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-39`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/convertible-bond"));
  await expectResult(page, "en", { contrast: sample, years }, "MA-39");
  assert.ok(!page.url().includes("sample="), "MA-39: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const figures = [
      money(expected.floorValueAtCall),
      expected.preTaxCost,
      expected.preTaxEquityCost,
    ];
    const quotes = [...figures, ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-39", quotes, cvbTexts.zh["cvb.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", [["wC", widest]]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", [
    ["wC", widest],
    ["k10", ma39Contrasts.atMaturity],
  ]);
}

// FAMA-89 (D1337) MA-41, the managerial statement analysis step of the management-accounting walk,
// by keyboard alone: "Open MA-41" in the companies list opens by Tab and Enter, fills the sample
// and leaves no `sample` in the address; the three tables match the sample, ROE 19.50 / 19.60 and
// effects -1.50 / -0.50 / 2.10 among them. In Chinese, ✦ opened by Enter quotes 19.60, 2.10, 7.00
// and -1.50 and the four sentences; Esc returns focus to ✦. I1 108000 (c) ties the effects; from
// the sample, P1 189000 (h) turns the spread to zero; from the sample, D0 2400000 (x1) leaves only
// the rule's text and blocks ✦ as out of scope; from the sample, I1 cleared blocks ✦ naming it. At
// 390 px, w and the sample in Chinese (green), w and the sample in English (red): every figure
// whole, the item column at least 8rem with no word broken inside it (D1253 ①), none of the three
// tables scrolling, nothing overflowing, and ✦ open covering the page; then n4 (D1 "1.234") in
// each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma41Contrasts, ma41ManagerialStatementAnalysis } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectResult,
  expectRuleBreak,
  expectTablesUnscrolled,
  fieldReason,
  fillMa41,
  type Ma41Case,
  msaTexts,
  sampleButton,
  shown,
  withPanel,
} from "./managerial-statement-analysis-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".msa-table";
const sample = ma41ManagerialStatementAnalysis;
const { inputs, expected } = sample;

/** Steps 4–7 in Chinese: c, then h, x1 and an empty I1, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa41(page, { currentInterest: "108000" });
  await expectResult(page, "zh", ma41Contrasts.tied, "MA-41 c");
  await activate(page, sampleButton(page, "zh"));
  await fillMa41(page, { currentOperatingProfit: "189000" });
  await expectResult(page, "zh", ma41Contrasts.zeroSpread, "MA-41 h");
  await activate(page, sampleButton(page, "zh"));
  await fillMa41(page, { priorNetDebt: "2400000" });
  await expectRuleBreak(page, "zh", "equity_not_positive", "MA-41 x1");
  await activate(page, sampleButton(page, "zh"));
  await fillMa41(page, { currentInterest: "" });
  const reason = fieldReason("zh", "missing", "currentInterest");
  await expectBlockedReason(page, "zh", reason, "MA-41 I1 cleared");
  await fillMa41(page, inputs);
  await expectResult(page, "zh", sample, "MA-41 back to the sample");
}

/** At 390 px, n4 (D1 "1.234"): no result, nothing overflowing. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const n4 = `MA-41 n4 ${language} at 390 px`;
  await fillMa41(page, { currentNetDebt: "1.234" });
  const reason = fieldReason(language, "fix", "currentNetDebt");
  await expectBlockedReason(page, language, reason, n4);
  await expectNoOverflow(page, n4);
}

type Witness = [name: string, contrast: Ma41Case];

/** One witness at 390 px: every figure whole, the item column laid out, nothing overflowing. */
async function expectWitnessLayout(page: Page, language: Language, [name, witness]: Witness) {
  const at = `MA-41 ${name} ${language}`;
  await fillMa41(page, witness.inputs);
  await expectResult(page, language, witness, at);
  await expectItemLayout(page, TABLE, 3, at);
  await expectTablesUnscrolled(page, at);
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
    await fillMa41(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-41. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = msaTexts[language];
  await visible(page.getByRole("heading", { name: t["msa.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectResult(page, language, sample, `MA-41 ${language}`);
}

/** Opens MA-41 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa41(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-41`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/managerial-statement-analysis"));
  await expectResult(page, "en", sample, "MA-41");
  assert.ok(!page.url().includes("sample="), "MA-41: the address keeps no sample");
  await dress(page, "zh", "green");
  const widest: Witness = ["w", ma41Contrasts.widest];
  try {
    const figures = [
      shown(expected.current.returnOnEquity),
      shown(expected.effects.leverage),
      shown(expected.current.spread),
      shown(expected.effects.operating),
    ];
    const quotes = [...figures, ...answerSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-41", quotes, msaTexts.zh["msa.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", [widest, ["sample", sample]]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", [widest, ["sample", sample]]);
}

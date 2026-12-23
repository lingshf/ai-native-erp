// FAMA-83 (D1322) MA-38, the portfolio risk and return step of the management-accounting walk, by
// keyboard alone: "Open MA-38" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; wB 50.00, Rp 14.00, σp 12.65 and σ̄ 16.00. In Chinese, ✦
// opened by Enter quotes Rp, σp, σ̄ and both sentences; Esc returns focus to ✦. ρ → -1 (b) falls
// below the lower security; from the sample, w 56 and ρ 0.18 (f′) show σp equal to σA yet below
// it; from the sample, sB cleared blocks ✦ naming B's standard deviation. At 390 px, w1 in
// Chinese (green) and w2 in English (red): every figure whole, the item column at least 8rem with
// no word broken inside it (D1253 ①), the table scrolling inside itself, nothing overflowing, and
// ✦ open covering the page; then n3 (w "50%") in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma38Contrasts, ma38PortfolioRisk, type PortfolioRiskContrast } from "@erp/core/textbook";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectPortfolio,
  field,
  fieldReason,
  fillMa38,
  ptfTexts,
  sampleButton,
  withPanel,
} from "./portfolio-risk-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".ptf-table";
const sample = ma38PortfolioRisk;
const { inputs, expected } = sample;

/** Steps 4–6 in Chinese: b, then f′ and an empty sB, each from the sample. */
async function expectContrasts(page: Page) {
  await fillMa38(page, { correlation: "-1" });
  await expectPortfolio(page, "zh", ma38Contrasts.opposite, "MA-38 b");
  await activate(page, sampleButton(page, "zh"));
  await fillMa38(page, { weightA: "56", correlation: "0.18" });
  await expectPortfolio(page, "zh", ma38Contrasts.shownLower, "MA-38 f′");
  await activate(page, sampleButton(page, "zh"));
  await fillMa38(page, { stdDevB: "" });
  const reason = fieldReason("zh", "missing", "stdDevB");
  await expectBlockedReason(page, "zh", reason, "MA-38 sB cleared");
  await fillMa38(page, inputs);
  await expectPortfolio(page, "zh", sample, "MA-38 back to the sample");
}

/** At 390 px, n3 (w "50%"): no result, and ✦ blocked naming the share in A. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-38 n3 ${language} at 390 px`;
  await field(page, "weightA").fill("50%");
  const reason = fieldReason(language, "fix", "weightA");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, PortfolioRiskContrast],
) {
  const at = `MA-38 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa38(page, witness.inputs);
    await expectPortfolio(page, language, witness, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa38(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-38. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = ptfTexts[language];
  await visible(page.getByRole("heading", { name: t["ptf.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectPortfolio(page, language, sample, `MA-38 ${language}`);
}

/** Opens MA-38 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa38(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-38`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/portfolio-risk"));
  await expectPortfolio(page, "en", sample, "MA-38");
  assert.ok(!page.url().includes("sample="), "MA-38: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const figures = [expected.portfolioReturn, expected.portfolioStdDev, expected.weightedStdDev];
    const quotes = [...figures.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-38", quotes, ptfTexts.zh["ptf.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma38Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma38Contrasts.w2]);
}

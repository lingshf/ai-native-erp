// FAMA-86 (D1331) FA-42, the cost-to-equity-method step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-42" in the companies list fills the sample and leaves no
// `sample` in the address; the disposal, initial cost, adjusted carrying amount and earnings
// tables (disposal gain 600,000.00, adjusted carrying amount 4,760,000.00, investment income
// 800,000.00) and the two claims match the sample's. ✦ opened by Enter quotes 480,000.00,
// 200,000.00, 80,000.00, 4,760,000.00, 400,000.00, 600,000.00, 800,000.00 and both claims; Esc
// returns focus to ✦. FV0 11,000,000 (b) says bargain; P 1,800,000 (h) says loss; pd 40.01 (r1)
// leaves only the remaining_below_influence text with ✦ out of scope; clearing r names it as
// missing. At 390 px, w1 in Chinese (green) and w3 in English (red) keep the item column at least
// 8rem with no word broken, the widest figure whole in its cell, each table scrolling inside
// itself and nothing overflowing, ✦ opened there covering the page (D947); n3 (以前年度净利润
// "1,500,000") in Chinese and in English names it to fix, the same in ✦'s title and the page's
// note. Every amount is written by `money()` (D1228). Nothing is written.
import type { Page } from "playwright";
import {
  type EquityMethodTransitionContrast,
  type EquityMethodTransitionSampleInputs,
  fa42Contrasts,
  fa42EquityMethodTransition,
  withFa42,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  emtTexts,
  expectBlockedReason,
  expectEquityMethodTransition,
  expectRuleBreak,
  fieldReason,
  fillFa42,
  RESULT_TABLES,
  sampleButton,
  withPanel,
} from "./equity-method-transition-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa42EquityMethodTransition;
const { bargain, bargainLoss, w1, w3 } = fa42Contrasts;

/** Steps 4–7: b, h, pd 40.01 (r1) out of scope, then r cleared. */
async function expectContrasts(page: Page) {
  await fillFa42(page, { acquisitionFairNetAssets: "11000000" });
  await expectEquityMethodTransition(page, "zh", bargain, "FA-42 b");
  await fillFa42(page, { disposalProceeds: "1800000" });
  await expectEquityMethodTransition(page, "zh", bargainLoss, "FA-42 h");
  await fillFa42(page, { disposedPercent: "40.01" });
  await expectRuleBreak(page, "zh", "remaining_below_influence", "FA-42 r1");
  await fillFa42(page, { reserveRate: "" });
  const missing = fieldReason("zh", "missing", "reserveRate");
  await expectBlockedReason(page, "zh", missing, "FA-42 r cleared");
}

const NARROW = 390;
const n3 = withFa42({ priorProfit: "1,500,000" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1331 窄屏: w1 and w3 with their figures, n3 (priorProfit "1,500,000") in both languages. */
const matrix: readonly (Narrow & {
  contrast?: EquityMethodTransitionContrast;
  inputs: EquityMethodTransitionSampleInputs;
})[] = [
  { name: "w1", language: "zh", theme: "green", contrast: w1, inputs: w1.inputs },
  { name: "w3", language: "en", theme: "red", contrast: w3, inputs: w3.inputs },
  { name: "n3", language: "zh", theme: "red", inputs: n3 },
  { name: "n3", language: "en", theme: "green", inputs: n3 },
];

/** The case's figures whole, the item column wide and unbroken, ✦ covering the page (D947). */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  {
    language,
    contrast,
    at,
  }: { language: Language; contrast: EquityMethodTransitionContrast; at: string },
) {
  await expectEquityMethodTransition(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 4, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: 以前年度净利润 to fix, the same in ✦'s title and the page's note, nothing overflowing. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "priorProfit"), at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-42. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = emtTexts[language];
  await visible(page.getByRole("heading", { name: t["emt.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectEquityMethodTransition(page, language, sample, `FA-42 ${language}`);
}

/** At 390 px, the matrix: whole figures or n3's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-42 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa42(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-42 from the list of `host`: the sample, ✦, b, h, r1, r cleared, then the 390 px matrix. */
export async function walkFa42(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/equity-method-transition?company=${host}`;
  await openFromList(page, { address, host }, "FA-42", route);
  await expectEquityMethodTransition(page, "zh", sample, "FA-42");
  const e = sample.expected;
  const amounts = [e.priorShare, e.currentShare, e.ociShare, e.adjustedCarryingAmount];
  amounts.push(e.costLessShare, e.disposalGain, e.investmentIncome);
  const quotes = [...amounts.map(money), ...claimSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-42", quotes, emtTexts.zh["emt.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

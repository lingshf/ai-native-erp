// FAMA-82 (D1321) FA-40, the fair value measurement step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-40" in the companies list fills the sample and leaves no
// `sample` in the address; the two markets' comparison, the measurement (market B, most
// advantageous, 23.00) and the claim match the sample's. ✦ opened by Enter quotes 22.00, 21.00,
// 23.00, 24.00 and the claim; Esc returns focus to ✦. Market A as principal (a) says
// principalOverAdvantageous; back to no principal market with TA 1 (c) says mostAdvantageous; TA
// 2 (d) leaves only the markets_tied text with ✦ out of scope; clearing PB names it as missing.
// At 390 px, w1 in Chinese (green) and w2 in English (red) keep the item column at least 8rem
// with no word broken, the widest figure whole in its cell, each table scrolling inside itself and
// nothing overflowing, ✦ opened there covering the page (D947); n3 (CB "2元") in Chinese and in
// English names CB to fix, the same in ✦'s title and the page's note. Every amount is written by
// `money()` (D1228). Nothing is written.
import type { Page } from "playwright";
import {
  type FairValueMeasurementContrast,
  type FairValueMeasurementSampleInputs,
  fa40Contrasts,
  fa40FairValueMeasurement,
  withFa40,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentence,
  expectBlockedReason,
  expectFairValueMeasurement,
  expectRuleBreak,
  fieldReason,
  fillFa40,
  fvmTexts,
  RESULT_TABLES,
  sampleButton,
  withPanel,
} from "./fair-value-measurement-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa40FairValueMeasurement;
const { principalA, cheaperA, w1, w2 } = fa40Contrasts;

/** Steps 4–7: a, back with TA 1 (c), TA 2 (d) out of scope, then PB cleared. */
async function expectContrasts(page: Page) {
  await fillFa40(page, { principalMarket: "A" });
  await expectFairValueMeasurement(page, "zh", principalA, "FA-40 a");
  await fillFa40(page, { principalMarket: "none", transactionCostA: "1" });
  await expectFairValueMeasurement(page, "zh", cheaperA, "FA-40 c");
  await fillFa40(page, { transactionCostA: "2" });
  await expectRuleBreak(page, "zh", "markets_tied", "FA-40 d");
  await fillFa40(page, { priceB: "" });
  const missing = fieldReason("zh", "missing", "priceB");
  await expectBlockedReason(page, "zh", missing, "FA-40 PB cleared");
}

const NARROW = 390;
const n3 = withFa40({ transportCostB: "2元" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1321 窄屏: w1 and w2 with their figures, n3 (CB "2元") in both languages with its reason. */
const matrix: readonly (Narrow & {
  contrast?: FairValueMeasurementContrast;
  inputs: FairValueMeasurementSampleInputs;
})[] = [
  { name: "w1", language: "zh", theme: "green", contrast: w1, inputs: w1.inputs },
  { name: "w2", language: "en", theme: "red", contrast: w2, inputs: w2.inputs },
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
  }: { language: Language; contrast: FairValueMeasurementContrast; at: string },
) {
  await expectFairValueMeasurement(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 2, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: CB to fix, the same in ✦'s title and the page's note, and nothing overflowing. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "transportCostB"), at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-40. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = fvmTexts[language];
  await visible(page.getByRole("heading", { name: t["fvm.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectFairValueMeasurement(page, language, sample, `FA-40 ${language}`);
}

/** At 390 px, the matrix: whole figures or CB's reason, no break or overflow; then zh and red again. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-40 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa40(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-40 from the list of `host`: the sample, ✦, a, c, d, PB cleared, then the 390 px matrix. */
export async function walkFa40(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/fair-value-measurement?company=${host}`;
  await openFromList(page, { address, host }, "FA-40", route);
  await expectFairValueMeasurement(page, "zh", sample, "FA-40");
  const { netB, netA, fairValue, priceLessTransportA } = sample.expected;
  const amounts = [netB, netA, fairValue, priceLessTransportA];
  const quotes = [...amounts.map(money), claimSentence("zh", sample)];
  await interpretStatements(page, guard, "FA-40", quotes, fvmTexts.zh["fvm.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

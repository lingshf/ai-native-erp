// FAMA-88 (D1336) FA-43, the sale-and-leaseback step of the financial-accounting walk (zh, red),
// by keyboard alone: "打开 FA-43" in the companies list fills the sample and leaves no `sample` in
// the address; the leaseback value, right-of-use and journal tables (lease value 3,706,432.77,
// right-of-use asset 1,983,859.66, gain recognised 677,426.89, entry 7,383,859.66) and the two
// claims match the sample's. ✦ opened by Enter quotes 7.7217, 3,706,432.77, 1,983,859.66,
// 3,306,432.77, 677,426.89, 400,000.00, 2,000,000.00, 1,322,573.11 and both claims; Esc returns
// focus to ✦. P 4,600,000 (c) says belowFair; P 5,000,000 (f) says atFair; the arrow keys choose
// 不属于销售 (i); back to a sale, R 750,000 (r3) leaves only the leaseback_whole_asset text with ✦
// out of scope; clearing R names it as missing. At 390 px, w in Chinese (green) and in English
// (red) keep the item column at least 8rem with no word broken, the widest figure (16 characters)
// whole in its cell, each table scrolling inside itself, the choice's two options and every field
// label whole and nothing overflowing, ✦ opened there covering the page (D947); n6 (转让价格
// "5,400,000") in Chinese and in English names it to fix, the same in ✦'s title and the page's
// note. Every amount is written by `money()` (D1228). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type SaleLeasebackContrast,
  type SaleLeasebackSampleInputs,
  fa43Contrasts,
  fa43SaleLeaseback,
  withFa43,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  expectBlockedReason,
  expectRuleBreak,
  expectSaleLeaseback,
  fieldReason,
  fillFa43,
  RESULT_TABLES,
  sampleButton,
  slbTexts,
  withPanel,
} from "./sale-leaseback-gui.ts";
import { claimSentences } from "./sale-leaseback-gui-cells.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa43SaleLeaseback;
const { belowFair, atFair, notSale, widest } = fa43Contrasts;

/** Steps 4–8: c, f, not a sale by the arrow keys (i), a sale with R 750,000 (r3), R cleared. */
async function expectContrasts(page: Page) {
  await fillFa43(page, "zh", { price: "4600000" });
  await expectSaleLeaseback(page, "zh", belowFair, "FA-43 c");
  await fillFa43(page, "zh", { price: "5000000" });
  await expectSaleLeaseback(page, "zh", atFair, "FA-43 f");
  await fillFa43(page, "zh", { price: "5400000", transfer: "notSale" });
  await expectSaleLeaseback(page, "zh", notSale, "FA-43 i");
  await fillFa43(page, "zh", { transfer: "sale", annualRent: "750000" });
  await expectRuleBreak(page, "zh", "leaseback_whole_asset", "FA-43 r3");
  await fillFa43(page, "zh", { annualRent: "" });
  const missing = fieldReason("zh", "missing", "annualRent");
  await expectBlockedReason(page, "zh", missing, "FA-43 R cleared");
}

const NARROW = 390;
const n6 = withFa43({ price: "5,400,000" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1336 窄屏: w with its figures in both languages, n6 (price "5,400,000") in both. */
const matrix: readonly (Narrow & {
  contrast?: SaleLeasebackContrast;
  inputs: SaleLeasebackSampleInputs;
})[] = [
  { name: "w", language: "zh", theme: "green", contrast: widest, inputs: widest.inputs },
  { name: "w", language: "en", theme: "red", contrast: widest, inputs: widest.inputs },
  { name: "n6", language: "zh", theme: "red", inputs: n6 },
  { name: "n6", language: "en", theme: "green", inputs: n6 },
];

/** The choice's two options and the six field labels: each on one line, no word broken. */
async function expectLabelsWhole(page: Page, at: string) {
  const labels = await page.locator(".slb-radio, .slb-field > label").evaluateAll((all) =>
    all.map((label) => {
      // The text alone: a radio's own box sits beside it at another height.
      const text = [...label.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
      const lines = text.reduce((count, node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return count + range.getClientRects().length;
      }, 0);
      const clipped = label.scrollWidth > label.clientWidth + 1;
      return { text: label.textContent ?? "", lines, clipped };
    }),
  );
  const options = labels.slice(0, 2).filter(({ lines }) => lines !== 1);
  assert.deepEqual(options, [], `${at}: each option on one line`);
  const clipped = labels.filter((label) => label.clipped).map(({ text }) => text);
  assert.deepEqual(clipped, [], `${at}: no label cut off`);
}

/** The case's figures whole, the item column wide and unbroken, ✦ covering the page (D947). */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  { language, contrast, at }: { language: Language; contrast: SaleLeasebackContrast; at: string },
) {
  await expectSaleLeaseback(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 3, at);
  await expectLabelsWhole(page, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n6: 转让价格 to fix, the same in ✦'s title and the page's note, nothing overflowing. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "price"), at);
  await expectLabelsWhole(page, at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-43. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = slbTexts[language];
  await visible(page.getByRole("heading", { name: t["slb.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectSaleLeaseback(page, language, sample, `FA-43 ${language}`);
}

/** At 390 px, the matrix: whole figures or n6's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-43 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa43(page, language, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-43 from the list of `host`: the sample, ✦, c, f, i, r3, R cleared, then the 390 px matrix. */
export async function walkFa43(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/sale-leaseback?company=${host}`;
  await openFromList(page, { address, host }, "FA-43", route);
  await expectSaleLeaseback(page, "zh", sample, "FA-43");
  const e = sample.expected;
  const amounts = [e.presentValue, e.rightOfUseAsset, e.marketValue, e.recognisedGain];
  amounts.push(e.offMarketAmount, e.totalGain, e.retainedGain);
  const quotes = [e.annuityFactor, ...amounts.map(money), ...claimSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-43", quotes, slbTexts.zh["slb.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

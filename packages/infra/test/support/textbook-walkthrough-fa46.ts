// FAMA-94 (D1352) FA-46, the sales-with-right-of-return step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-46" in the companies list fills the sample and leaves no
// `sample` in the address; the refund and revenue tables (500,000.00 / 400,000.00 at sale,
// −125,000.00 / −100,000.00 at the balance sheet date, 75,000.00 / 60,000.00 left, cumulative
// 2,200,000.00 / 1,760,000.00) and the two claims match the sample's. ✦ opened by Enter quotes
// 500,000.00, 2,000,000.00, 125,000.00, 75,000.00, 2,200,000.00, the method sentence, both claims
// and the cumulative sentence; Esc returns focus to ✦. k 900 says more (b); the sample again with
// r1 25 says higher (f); the sample again with k 5,001 (x1) leaves only the returned_exceeds_sold
// text with ✦ out of scope; the sample again with k cleared names it as missing. At 390 px, w in
// Chinese (green) and in English (red) and the sample in both keep the item column at least 8rem
// with no word broken, the widest figure (−999,989,000.01) whole in its cell, the sample's tables
// not scrolling sideways (w's may, in their scroll-hint frames, D1343 / D1344) and the page itself
// never, the claims, footnote and every field label whole and nothing overflowing, ✦ opened there
// covering the page (D947); n3 (n "5000.5") in Chinese and in English names it to fix, the same in
// ✦'s title and the page's note. Every amount is written by `money()` (D1228). Nothing is written.
import type { Page } from "playwright";
import {
  fa46Contrasts,
  fa46SalesWithRightOfReturn,
  type SalesWithRightOfReturnContrast,
  type SalesWithRightOfReturnSampleInputs,
  withFa46,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  expectBlockedReason,
  expectRuleBreak,
  expectSalesWithRightOfReturn,
  expectTableFrames,
  fieldReason,
  fillFa46,
  RESULT_TABLES,
  sampleButton,
  swrTexts,
  withPanel,
} from "./sales-with-right-of-return-gui.ts";
import {
  claimSentences,
  methodSentence,
  totalSentence,
} from "./sales-with-right-of-return-gui-cells.ts";
import { activate, interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectTextWhole } from "./textbook-walkthrough-layout.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa46SalesWithRightOfReturn;
const { b, f, w } = fa46Contrasts;

/** The sample button by keyboard, and the sample back on the page. */
async function reloadSample(page: Page, language: Language, at: string) {
  await activate(page, sampleButton(page, language));
  await expectSalesWithRightOfReturn(page, language, sample, at);
}

/** Steps 4–7: k 900 (b); the sample with r1 25 (f), with k 5,001 (x1), with k cleared. */
async function expectContrasts(page: Page) {
  await fillFa46(page, { unitsReturned: "900" });
  await expectSalesWithRightOfReturn(page, "zh", b, "FA-46 b");
  await reloadSample(page, "zh", "FA-46 sample before f");
  await fillFa46(page, { revisedReturnRate: "25" });
  await expectSalesWithRightOfReturn(page, "zh", f, "FA-46 f");
  await reloadSample(page, "zh", "FA-46 sample before x1");
  await fillFa46(page, { unitsReturned: "5001" });
  await expectRuleBreak(page, "zh", "returned_exceeds_sold", "FA-46 x1");
  await reloadSample(page, "zh", "FA-46 sample before k cleared");
  await fillFa46(page, { unitsReturned: "" });
  const missing = fieldReason("zh", "missing", "unitsReturned");
  await expectBlockedReason(page, "zh", missing, "FA-46 k cleared");
}

const NARROW = 390;
const n3 = withFa46({ quantitySold: "5000.5" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1352 D1253 自查 窄屏: w and the sample with their figures in both languages, n3 in both. */
const matrix: readonly (Narrow & {
  contrast?: SalesWithRightOfReturnContrast;
  inputs: SalesWithRightOfReturnSampleInputs;
})[] = [
  { name: "w", language: "zh", theme: "green", contrast: w, inputs: w.inputs },
  { name: "w", language: "en", theme: "red", contrast: w, inputs: w.inputs },
  { name: "sample", language: "zh", theme: "red", contrast: sample, inputs: sample.inputs },
  { name: "sample", language: "en", theme: "green", contrast: sample, inputs: sample.inputs },
  { name: "n3", language: "zh", theme: "red", inputs: n3 },
  { name: "n3", language: "en", theme: "green", inputs: n3 },
];

/** Every field label, the claims and the footnote: nothing cut off, no English word broken. */
const WHOLE_TEXT =
  ".swr-field > label, .swr-group > legend, .swr-claim, .swr-results-body > p.swr-note";

/** The case's figures whole, the item column wide, only w's tables scrolling, ✦ covering. */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  {
    language,
    contrast,
    at,
  }: { language: Language; contrast: SalesWithRightOfReturnContrast; at: string },
) {
  await expectSalesWithRightOfReturn(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 2, at);
  await expectTableFrames(page, at, contrast === w);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: n to fix, the same in ✦'s title and the page's note. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "quantitySold"), at);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-46. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = swrTexts[language];
  await visible(page.getByRole("heading", { name: t["swr.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectSalesWithRightOfReturn(page, language, sample, `FA-46 ${language}`);
}

/** At 390 px, the matrix: whole figures or n3's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-46 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa46(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-46 from the list of `host`: the sample, ✦, b, f, x1, k cleared, then the 390 px matrix. */
export async function walkFa46(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/sales-with-right-of-return?company=${host}`;
  await openFromList(page, { address, host }, "FA-46", route);
  await expectSalesWithRightOfReturn(page, "zh", sample, "FA-46");
  const figures = ["500000.00", "2000000.00", "125000.00", "75000.00", "2200000.00"].map(money);
  const quotes = [
    ...figures,
    methodSentence("zh", sample),
    ...claimSentences("zh", sample),
    totalSentence("zh", sample),
  ];
  await interpretStatements(page, guard, "FA-46", quotes, swrTexts.zh["swr.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

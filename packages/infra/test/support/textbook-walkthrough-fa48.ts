// FAMA-98 (D1364) FA-48, the significant financing step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-48" in the companies list fills the sample (deferred) and
// leaves no `sample` in the address; the price table (1,210,000.00, price 1,000,000.00, component
// 210,000.00), the year-by-year table (interest 100,000.00 and 110,000.00) and the two claims
// match the sample's. ✦ opened by Enter quotes 1,000,000.00, 210,000.00, 100,000.00, 110,000.00,
// the method sentence, both claims and the close sentence; Esc returns focus to ✦. Advance by
// arrow key with K 1,000,000 prices 1,210,000.00 (a); the sample again with n 1 drops table 2 (b);
// the sample again with r 0 prices the consideration (c); the sample again with K cleared names
// it as missing. At 390 px, w in Chinese (green) and in English (red) and the sample in both keep
// the price table's item column at least 8rem with no word broken, the widest figures whole in
// their cells and no header or amount broken in table 2, the sample's tables not scrolling
// sideways (w's may, in their scroll-hint frames, D1343 / D1344) and the page itself never, the
// claims, footnote and every field label whole and nothing overflowing, ✦ opened there covering
// the page (D947); n3 (n "2.5") in Chinese and in English names it to fix, the same in ✦'s title
// and the page's note. Every amount is written by `money()` (D1228). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  fa48Contrasts,
  fa48SignificantFinancing,
  type SignificantFinancingContrast,
  type SignificantFinancingSampleInputs,
  withFa48,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  expectBlockedReason,
  expectSignificantFinancing,
  expectTableFrames,
  fieldReason,
  fillFa48,
  sampleButton,
  sfcTexts,
  withPanel,
} from "./significant-financing-gui.ts";
import { answerSentences } from "./significant-financing-gui-cells.ts";
import { activate, interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { brokenWords, expectTextWhole } from "./textbook-walkthrough-layout.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa48SignificantFinancing;
const { a, b, c, w } = fa48Contrasts;

/** The sample button by keyboard, and the sample back on the page. */
async function reloadSample(page: Page, language: Language, at: string) {
  await activate(page, sampleButton(page, language));
  await expectSignificantFinancing(page, language, sample, at);
}

/** Steps 4–7: advance with K 1,000,000 (a); the sample with n 1 (b), r 0 (c), K cleared. */
async function expectContrasts(page: Page) {
  await fillFa48(page, "zh", { timing: "advance", consideration: "1000000" });
  await expectSignificantFinancing(page, "zh", a, "FA-48 a");
  await reloadSample(page, "zh", "FA-48 sample before b");
  await fillFa48(page, "zh", { years: "1" });
  await expectSignificantFinancing(page, "zh", b, "FA-48 b");
  await reloadSample(page, "zh", "FA-48 sample before c");
  await fillFa48(page, "zh", { discountRate: "0" });
  await expectSignificantFinancing(page, "zh", c, "FA-48 c");
  await reloadSample(page, "zh", "FA-48 sample before K cleared");
  await fillFa48(page, "zh", { consideration: "" });
  const missing = fieldReason("zh", "missing", "consideration");
  await expectBlockedReason(page, "zh", missing, "FA-48 K cleared");
}

const NARROW = 390;
const n3 = withFa48({ years: "2.5" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1364 D1253 自查 窄屏: w and the sample with their figures in both languages, n3 in both. */
const matrix: readonly (Narrow & {
  contrast?: SignificantFinancingContrast;
  inputs: SignificantFinancingSampleInputs;
})[] = [
  { name: "w", language: "zh", theme: "green", contrast: w, inputs: w.inputs },
  { name: "w", language: "en", theme: "red", contrast: w, inputs: w.inputs },
  { name: "sample", language: "zh", theme: "red", contrast: sample, inputs: sample.inputs },
  { name: "sample", language: "en", theme: "green", contrast: sample, inputs: sample.inputs },
  { name: "n3", language: "zh", theme: "red", inputs: n3 },
  { name: "n3", language: "en", theme: "green", inputs: n3 },
];

/** Every field label and option, the claims and the footnote: nothing cut off or broken. */
const WHOLE_TEXT = [
  ".sfc-field > label",
  ".sfc-group > legend",
  ".sfc-radio",
  ".sfc-claim",
  ".sfc-results-body > p.sfc-note",
].join(", ");

type Widest = { language: Language; contrast: SignificantFinancingContrast; at: string };

/** The case's figures whole, the item column wide, only w's tables scrolling, ✦ covering. */
async function expectWidest(page: Page, writes: WriteGuard, { language, contrast, at }: Widest) {
  await expectSignificantFinancing(page, language, contrast, at);
  await expectItemLayout(page, ".sfc-table-price", 1, at);
  const schedule = await brokenWords(page, ".sfc-table-schedule");
  assert.deepEqual(schedule.broken, [], `${at}: table 2's numbers and headers on one line`);
  await expectTableFrames(page, at, contrast === w);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: n to fix, the same in ✦'s title and the page's note. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "years"), at);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-48. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = sfcTexts[language];
  await visible(page.getByRole("heading", { name: t["sfc.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectSignificantFinancing(page, language, sample, `FA-48 ${language}`);
}

/** At 390 px, the matrix: whole figures or n3's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-48 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa48(page, language, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-48 from the list of `host`: the sample, ✦, a, b, c, K cleared, then the 390 px matrix. */
export async function walkFa48(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/significant-financing?company=${host}`;
  await openFromList(page, { address, host }, "FA-48", route);
  await expectSignificantFinancing(page, "zh", sample, "FA-48");
  const figures = ["1000000.00", "210000.00", "100000.00", "110000.00"].map(money);
  const quotes = [...figures, ...answerSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-48", quotes, sfcTexts.zh["sfc.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

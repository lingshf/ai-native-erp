// FAMA-90 (D1340) FA-44, the variable-consideration step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-44" in the companies list fills the sample and leaves no
// `sample` in the address; the outcomes and transaction price tables (expected value 130,000.00,
// included 100,000.00, transaction price 1,100,000.00) and the two claims match the sample's. ✦
// opened by Enter quotes 130,000.00, 200,000.00, 100,000.00, 1,100,000.00, the estimates sentence
// and both claims; Esc returns focus to ✦. The arrow keys choose 最可能发生金额法 (c); the sample
// again with C 150,000 says notBinding (a); the sample again with p3 49.99 (x1) leaves only the
// probability_sum text with ✦ out of scope; the sample again with C cleared names it as missing.
// At 390 px, w in Chinese (green) and in English (red) and the sample in both keep the item column
// at least 8rem with no word broken, the widest figure (16 characters) whole in its cell, the
// sample's tables not scrolling sideways (w's outcomes table may, in its scroll-hint frame, D1343)
// and the page itself never, the claims, footnote and every field label whole and nothing
// overflowing, ✦ opened there covering the page (D947); n4 (p1 "12.345") in Chinese and in English
// names it to fix, the same in ✦'s title and the page's note. Every amount is written by `money()`
// (D1228). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type VariableConsiderationContrast,
  type VariableConsiderationSampleInputs,
  fa44Contrasts,
  fa44VariableConsideration,
  withFa44,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  expectBlockedReason,
  expectRuleBreak,
  expectTableFrames,
  expectVariableConsideration,
  fieldReason,
  fillFa44,
  RESULT_TABLES,
  sampleButton,
  vcTexts,
  withPanel,
} from "./variable-consideration-gui.ts";
import { claimSentences, estimatesSentence } from "./variable-consideration-gui-cells.ts";
import { activate, interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa44VariableConsideration;
const { a, c, w } = fa44Contrasts;

/** The sample button by keyboard, and the sample back on the page. */
async function reloadSample(page: Page, language: Language, at: string) {
  await activate(page, sampleButton(page, language));
  await expectVariableConsideration(page, language, sample, at);
}

/** Steps 4–7: 最可能发生金额法 (c); the sample with C 150,000 (a), with p3 49.99 (x1), C cleared. */
async function expectContrasts(page: Page) {
  await fillFa44(page, { method: "mostLikely" });
  await expectVariableConsideration(page, "zh", c, "FA-44 c");
  await reloadSample(page, "zh", "FA-44 sample before a");
  await fillFa44(page, { constraintAmount: "150000" });
  await expectVariableConsideration(page, "zh", a, "FA-44 a");
  await reloadSample(page, "zh", "FA-44 sample before x1");
  await fillFa44(page, { probability3: "49.99" });
  await expectRuleBreak(page, "zh", "probability_sum", "FA-44 x1");
  await reloadSample(page, "zh", "FA-44 sample before C cleared");
  await fillFa44(page, { constraintAmount: "" });
  const missing = fieldReason("zh", "missing", "constraintAmount");
  await expectBlockedReason(page, "zh", missing, "FA-44 C cleared");
}

const NARROW = 390;
const n4 = withFa44({ probability1: "12.345" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1340 D1253 自查 窄屏: w and the sample with their figures in both languages, n4 in both. */
const matrix: readonly (Narrow & {
  contrast?: VariableConsiderationContrast;
  inputs: VariableConsiderationSampleInputs;
})[] = [
  { name: "w", language: "zh", theme: "green", contrast: w, inputs: w.inputs },
  { name: "w", language: "en", theme: "red", contrast: w, inputs: w.inputs },
  { name: "sample", language: "zh", theme: "red", contrast: sample, inputs: sample.inputs },
  { name: "sample", language: "en", theme: "green", contrast: sample, inputs: sample.inputs },
  { name: "n4", language: "zh", theme: "red", inputs: n4 },
  { name: "n4", language: "en", theme: "green", inputs: n4 },
];

/** Every field label, the claims and the footnote: nothing cut off, no English word broken. */
async function expectTextWhole(page: Page, at: string) {
  const texts = await page
    .locator(".vc-field > label, .vc-group > legend, .vc-claim, .vc-results-body > p.vc-note")
    .evaluateAll((all) =>
      all.map((element) => {
        const broken: string[] = [];
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (const word of (node.textContent ?? "").matchAll(/[A-Za-z()%]+/g)) {
            const range = document.createRange();
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            if (range.getClientRects().length !== 1) broken.push(word[0]);
          }
        }
        const clipped = element.scrollWidth > element.clientWidth + 1;
        return { text: element.textContent ?? "", broken, clipped };
      }),
    );
  const cut = texts.filter(({ clipped, broken }) => clipped || broken.length);
  assert.deepEqual(cut, [], `${at}: labels, claims and footnote whole`);
}

/** The case's figures whole, the item column wide, only w's outcomes scrolling, ✦ covering. */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  {
    language,
    contrast,
    at,
  }: { language: Language; contrast: VariableConsiderationContrast; at: string },
) {
  await expectVariableConsideration(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 2, at);
  await expectTableFrames(page, at, contrast === w);
  await expectTextWhole(page, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n4: outcome 1's probability to fix, the same in ✦'s title and the page's note. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "probability1"), at);
  await expectTextWhole(page, at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-44. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = vcTexts[language];
  await visible(page.getByRole("heading", { name: t["vc.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectVariableConsideration(page, language, sample, `FA-44 ${language}`);
}

/** At 390 px, the matrix: whole figures or n4's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-44 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa44(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-44 from the list of `host`: the sample, ✦, c, a, x1, C cleared, then the 390 px matrix. */
export async function walkFa44(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/variable-consideration?company=${host}`;
  await openFromList(page, { address, host }, "FA-44", route);
  await expectVariableConsideration(page, "zh", sample, "FA-44");
  const figures = ["130000", "200000", "100000", "1100000"].map(money);
  const quotes = [...figures, estimatesSentence("zh", sample), ...claimSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-44", quotes, vcTexts.zh["vc.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

// FAMA-79 (D1315) FA-39, the business-combination step of the financial-accounting walk (zh, red),
// by keyboard alone: "打开 FA-39" in the companies list fills the sample and leaves no `sample` in
// the address; the cost table, the two-line entry and the two claims match the sample's. ✦ opened
// by Enter quotes 9,000,000.00, 8,000,000.00, 1,000,000.00, 2,000,000.00 and both sentences; Esc
// returns focus to ✦. Common control (a) shows the initial-cost table and a four-line entry; back
// to not under common control with C → 7000000 (b) the cost does not exceed the share; clearing V
// names it as missing. At 390 px, w1 in Chinese (green) and w2 in English (red) keep the item
// column at least 8rem with no word broken, the widest figure whole in its cell, each table
// scrolling inside itself and nothing overflowing, ✦ opened there covering the page (D947); n3
// (V "10%") in Chinese and in English names V to fix, the same in ✦'s title and the page's note.
// Every amount is written by `money()` (D1228). Nothing is written.
import type { Page } from "playwright";
import {
  type BusinessCombinationContrast,
  type BusinessCombinationSampleInputs,
  fa39BusinessCombination,
  fa39Contrasts,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  bcmTexts,
  claimSentences,
  expectBlockedReason,
  expectBusinessCombination,
  fieldReason,
  fillFa39,
  RESULT_TABLES,
  withPanel,
} from "./business-combination-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa39BusinessCombination;
const { common, bargain, w1, w2 } = fa39Contrasts;

/** Steps 4–6: common control (a), back with C 7000000 (b), then V cleared. */
async function expectContrasts(page: Page) {
  await fillFa39(page, { controlType: "common" });
  await expectBusinessCombination(page, "zh", common, "FA-39 a");
  await fillFa39(page, { controlType: "nonCommon", consideration: "7000000" });
  await expectBusinessCombination(page, "zh", bargain, "FA-39 b");
  await fillFa39(page, { fairNetAssets: "" });
  const missing = fieldReason("zh", "missing", "fairNetAssets");
  await expectBlockedReason(page, "zh", missing, "FA-39 V cleared");
}

const NARROW = 390;
type Narrow = { name: string; language: Language; theme: Theme };
/** D1315 窄屏: w1 and w2 with their figures, n3 (V "10%") in both languages with its reason. */
const matrix: readonly (Narrow & {
  combination?: BusinessCombinationContrast;
  inputs: BusinessCombinationSampleInputs;
})[] = [
  { name: "w1", language: "zh", theme: "green", combination: w1, inputs: w1.inputs },
  { name: "w2", language: "en", theme: "red", combination: w2, inputs: w2.inputs },
  { name: "n3", language: "zh", theme: "red", inputs: { ...sample.inputs, fairNetAssets: "10%" } },
  {
    name: "n3",
    language: "en",
    theme: "green",
    inputs: { ...sample.inputs, fairNetAssets: "10%" },
  },
];

/** The case's figures whole, the item column wide and unbroken, ✦ covering the page (D947). */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  {
    language,
    combination,
    at,
  }: { language: Language; combination: BusinessCombinationContrast; at: string },
) {
  await expectBusinessCombination(page, language, combination, at);
  await expectItemLayout(page, RESULT_TABLES, 2, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: V to fix, the same in ✦'s title and the page's note, and nothing overflowing. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "fairNetAssets"), at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-39. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = bcmTexts[language];
  await visible(page.getByRole("heading", { name: t["bcm.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["bcm.sample"], exact: true }).click();
  await expectBusinessCombination(page, language, sample, `FA-39 ${language}`);
}

/** At 390 px, the matrix: whole figures or V's reason, no break or overflow; then zh and red again. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, combination, inputs } of matrix) {
      const at = `FA-39 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa39(page, inputs);
      if (combination) await expectWidest(page, writes, { language, combination, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-39 from the list of `host`: the sample, ✦, a, b, V cleared, then the 390 px matrix. */
export async function walkFa39(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/business-combination?company=${host}`;
  await openFromList(page, { address, host }, "FA-39", route);
  await expectBusinessCombination(page, "zh", sample, "FA-39");
  const { fairShare, goodwill, nonControllingInterest } = sample.expected;
  const amounts = [sample.inputs.consideration, fairShare, goodwill, nonControllingInterest];
  const quotes = [...amounts.map((amount) => money(amount ?? "")), ...claimSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-39", quotes, bcmTexts.zh["bcm.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

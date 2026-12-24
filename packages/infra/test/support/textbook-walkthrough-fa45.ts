// FAMA-92 (D1347) FA-45, the customer-loyalty-points step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-45" in the companies list fills the sample and leaves no
// `sample` in the address; the allocation and revenue tables (allocated 91,324.20 / 8,675.80,
// this period 4,109.59, contract liability 4,566.21) and the two claims match the sample's. ✦
// opened by Enter quotes 9,500.00, 91,324.20, 8,675.80, 4,109.59, 4,566.21, the method sentence
// and both claims; Esc returns focus to ✦. P 120,000 says premium (f); the sample again with
// R 9,500 says complete (b); the sample again with E 10,001 (x1) leaves only the
// expected_exceeds_granted text with ✦ out of scope; the sample again with Q cleared names it as
// missing. At 390 px, w in Chinese (green) and in English (red) and the sample in both keep the
// item column at least 8rem with no word broken, the widest figure (16 characters) whole in its
// cell, the sample's tables not scrolling sideways (w's may, in their scroll-hint frames, D1343 /
// D1344) and the page itself never, the claims, footnote and every field label whole and nothing
// overflowing, ✦ opened there covering the page (D947); n3 (N "10000.5") in Chinese and in
// English names it to fix, the same in ✦'s title and the page's note. Every amount is written by
// `money()` (D1228). Nothing is written.
import type { Page } from "playwright";
import {
  type CustomerLoyaltyPointsContrast,
  type CustomerLoyaltyPointsSampleInputs,
  fa45Contrasts,
  fa45CustomerLoyaltyPoints,
  withFa45,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  clpTexts,
  expectBlockedReason,
  expectCustomerLoyaltyPoints,
  expectRuleBreak,
  expectTableFrames,
  fieldReason,
  fillFa45,
  RESULT_TABLES,
  sampleButton,
  withPanel,
} from "./customer-loyalty-points-gui.ts";
import { claimSentences, methodSentence } from "./customer-loyalty-points-gui-cells.ts";
import { activate, interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectTextWhole } from "./textbook-walkthrough-layout.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa45CustomerLoyaltyPoints;
const { b, f, w } = fa45Contrasts;

/** The sample button by keyboard, and the sample back on the page. */
async function reloadSample(page: Page, language: Language, at: string) {
  await activate(page, sampleButton(page, language));
  await expectCustomerLoyaltyPoints(page, language, sample, at);
}

/** Steps 4–7: P 120,000 (f); the sample with R 9,500 (b), with E 10,001 (x1), Q cleared. */
async function expectContrasts(page: Page) {
  await fillFa45(page, { contractPrice: "120000" });
  await expectCustomerLoyaltyPoints(page, "zh", f, "FA-45 f");
  await reloadSample(page, "zh", "FA-45 sample before b");
  await fillFa45(page, { pointsRedeemed: "9500" });
  await expectCustomerLoyaltyPoints(page, "zh", b, "FA-45 b");
  await reloadSample(page, "zh", "FA-45 sample before x1");
  await fillFa45(page, { expectedTotalRedemption: "10001" });
  await expectRuleBreak(page, "zh", "expected_exceeds_granted", "FA-45 x1");
  await reloadSample(page, "zh", "FA-45 sample before Q cleared");
  await fillFa45(page, { priorPointsRevenue: "" });
  const missing = fieldReason("zh", "missing", "priorPointsRevenue");
  await expectBlockedReason(page, "zh", missing, "FA-45 Q cleared");
}

const NARROW = 390;
const n3 = withFa45({ pointsGranted: "10000.5" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1347 D1253 自查 窄屏: w and the sample with their figures in both languages, n3 in both. */
const matrix: readonly (Narrow & {
  contrast?: CustomerLoyaltyPointsContrast;
  inputs: CustomerLoyaltyPointsSampleInputs;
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
  ".clp-field > label, .clp-group > legend, .clp-claim, .clp-results-body > p.clp-note";

/** The case's figures whole, the item column wide, only w's tables scrolling, ✦ covering. */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  {
    language,
    contrast,
    at,
  }: { language: Language; contrast: CustomerLoyaltyPointsContrast; at: string },
) {
  await expectCustomerLoyaltyPoints(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 2, at);
  await expectTableFrames(page, at, contrast === w);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: N to fix, the same in ✦'s title and the page's note. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "pointsGranted"), at);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-45. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = clpTexts[language];
  await visible(page.getByRole("heading", { name: t["clp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectCustomerLoyaltyPoints(page, language, sample, `FA-45 ${language}`);
}

/** At 390 px, the matrix: whole figures or n3's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-45 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa45(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-45 from the list of `host`: the sample, ✦, f, b, x1, Q cleared, then the 390 px matrix. */
export async function walkFa45(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/customer-loyalty-points?company=${host}`;
  await openFromList(page, { address, host }, "FA-45", route);
  await expectCustomerLoyaltyPoints(page, "zh", sample, "FA-45");
  const figures = ["9500", "91324.20", "8675.80", "4109.59", "4566.21"].map(money);
  const quotes = [...figures, methodSentence("zh", sample), ...claimSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-45", quotes, clpTexts.zh["clp.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

// FAMA-96 (D1361) FA-47, the contract costs step of the financial-accounting walk (zh, red), by
// keyboard alone: "打开 FA-47" in the companies list fills the sample and leaves no `sample` in
// the address; the capitalisation and impairment test tables (assets 120,000.00 / 360,000.00,
// 2,000.00 / 6,000.00 a month, carrying 96,000.00 / 288,000.00, 384,000.00 against a difference of
// 300,000.00, impairment 84,000.00) and the two claims match the sample's. ✦ opened by Enter
// quotes 384,000.00, 300,000.00, 84,000.00, 2,000.00, the method sentence, both claims and the
// total sentence; Esc returns focus to ✦. E 1,000,000 impairs all (b); the sample again with T 12
// and m 6 applies the expedient (c); the sample again with m 61 (x1) leaves only the
// elapsed_exceeds_period text with ✦ out of scope; the sample again with E cleared names it as
// missing. At 390 px, w in Chinese (green) and in English (red) and the sample in both keep the
// item column at least 8rem with no word broken, the widest figures (19,999,999.98 and
// −9,999,999.99) whole in their cells, the sample's tables not scrolling sideways (w's may, in
// their scroll-hint frames, D1343 / D1344) and the page itself never, the claims, footnote and
// every field label whole and nothing overflowing, ✦ opened there covering the page (D947); n3
// (T "60.5") in Chinese and in English names it to fix, the same in ✦'s title and the page's
// note. Every amount is written by `money()` (D1228). Nothing is written.
import type { Page } from "playwright";
import {
  type ContractCostsContrast,
  type ContractCostsSampleInputs,
  fa47ContractCosts,
  fa47Contrasts,
  withFa47,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import {
  ccsTexts,
  expectBlockedReason,
  expectContractCosts,
  expectRuleBreak,
  expectTableFrames,
  fieldReason,
  fillFa47,
  RESULT_TABLES,
  sampleButton,
  withPanel,
} from "./contract-costs-gui.ts";
import { claimSentences, methodSentence, totalSentence } from "./contract-costs-gui-cells.ts";
import { activate, interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectTextWhole } from "./textbook-walkthrough-layout.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa47ContractCosts;
const { b, c, w } = fa47Contrasts;

/** The sample button by keyboard, and the sample back on the page. */
async function reloadSample(page: Page, language: Language, at: string) {
  await activate(page, sampleButton(page, language));
  await expectContractCosts(page, language, sample, at);
}

/** Steps 4–7: E 1,000,000 (b); the sample with T 12 and m 6 (c), with m 61 (x1), with E cleared. */
async function expectContrasts(page: Page) {
  await fillFa47(page, { costsToCome: "1000000" });
  await expectContractCosts(page, "zh", b, "FA-47 b");
  await reloadSample(page, "zh", "FA-47 sample before c");
  await fillFa47(page, { amortisationMonths: "12", elapsedMonths: "6" });
  await expectContractCosts(page, "zh", c, "FA-47 c");
  await reloadSample(page, "zh", "FA-47 sample before x1");
  await fillFa47(page, { elapsedMonths: "61" });
  await expectRuleBreak(page, "zh", "elapsed_exceeds_period", "FA-47 x1");
  await reloadSample(page, "zh", "FA-47 sample before E cleared");
  await fillFa47(page, { costsToCome: "" });
  const missing = fieldReason("zh", "missing", "costsToCome");
  await expectBlockedReason(page, "zh", missing, "FA-47 E cleared");
}

const NARROW = 390;
const n3 = withFa47({ amortisationMonths: "60.5" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1361 D1253 自查 窄屏: w and the sample with their figures in both languages, n3 in both. */
const matrix: readonly (Narrow & {
  contrast?: ContractCostsContrast;
  inputs: ContractCostsSampleInputs;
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
  ".ccs-field > label, .ccs-group > legend, .ccs-claim, .ccs-results-body > p.ccs-note";

/** The case's figures whole, the item column wide, only w's tables scrolling, ✦ covering. */
async function expectWidest(
  page: Page,
  writes: WriteGuard,
  { language, contrast, at }: { language: Language; contrast: ContractCostsContrast; at: string },
) {
  await expectContractCosts(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 2, at);
  await expectTableFrames(page, at, contrast === w);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: T to fix, the same in ✦'s title and the page's note. */
async function expectFix(page: Page, language: Language, at: string) {
  const reason = fieldReason(language, "fix", "amortisationMonths");
  await expectBlockedReason(page, language, reason, at);
  await expectTextWhole(page, WHOLE_TEXT, at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-47. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = ccsTexts[language];
  await visible(page.getByRole("heading", { name: t["ccs.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectContractCosts(page, language, sample, `FA-47 ${language}`);
}

/** At 390 px, the matrix: whole figures or n3's reason, no break or overflow; then zh and red. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-47 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa47(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-47 from the list of `host`: the sample, ✦, b, c, x1, E cleared, then the 390 px matrix. */
export async function walkFa47(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/contract-costs?company=${host}`;
  await openFromList(page, { address, host }, "FA-47", route);
  await expectContractCosts(page, "zh", sample, "FA-47");
  const figures = ["384000.00", "300000.00", "84000.00", "2000.00"].map(money);
  const quotes = [
    ...figures,
    methodSentence("zh", sample),
    ...claimSentences("zh", sample),
    totalSentence("zh", sample),
  ];
  await interpretStatements(page, guard, "FA-47", quotes, ccsTexts.zh["ccs.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

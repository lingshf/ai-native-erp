// FAMA-84 (D1326) FA-41, the defined benefit plan step of the financial-accounting walk (zh, red),
// by keyboard alone: "打开 FA-41" in the companies list fills the sample and leaves no `sample` in
// the address; the obligation, plan assets and net liability tables (profit or loss 130.00, other
// comprehensive income −50.00, closing net liability 280.00) and the claim match the sample's. ✦
// opened by Enter quotes 130.00, 10.00, 50.00, 40.00, 280.00 and the claim; Esc returns focus to ✦.
// Closing assets 930 (a) say gain; 920 (b) say none; 1,200 (d) leave only the plan_surplus text
// with ✦ out of scope; clearing service cost names it as missing. At 390 px, the sample in Chinese
// and in English shows all three tables whole, nothing to scroll sideways (S82 ④); w1 in Chinese
// (green) and w2 in English (red) keep the item column at least 8rem with no word broken, the
// widest figure whole in its cell, each table scrolling inside itself and nothing overflowing, ✦
// opened there covering the page (D947); n3 (A1 "870元") in Chinese and in English names A1 to fix,
// the same in ✦'s title and the page's note. Every amount is written by `money()` (D1228). Nothing
// is written.
import type { Page } from "playwright";
import {
  type DefinedBenefitPlanContrast,
  type DefinedBenefitPlanSampleInputs,
  fa41Contrasts,
  fa41DefinedBenefitPlan,
  withFa41,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentence,
  dbpTexts,
  expectBlockedReason,
  expectDefinedBenefitPlan,
  expectRuleBreak,
  fieldReason,
  fillFa41,
  RESULT_TABLES,
  sampleButton,
  withPanel,
} from "./defined-benefit-plan-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectTableFits } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const sample = fa41DefinedBenefitPlan;
const { gain, none, w1, w2 } = fa41Contrasts;

/** Steps 4–7: a, b, A1 1,200 (d) out of scope, then SC cleared. */
async function expectContrasts(page: Page) {
  await fillFa41(page, { closingAssets: "930" });
  await expectDefinedBenefitPlan(page, "zh", gain, "FA-41 a");
  await fillFa41(page, { closingAssets: "920" });
  await expectDefinedBenefitPlan(page, "zh", none, "FA-41 b");
  await fillFa41(page, { closingAssets: "1200" });
  await expectRuleBreak(page, "zh", "plan_surplus", "FA-41 d");
  await fillFa41(page, { currentServiceCost: "" });
  const missing = fieldReason("zh", "missing", "currentServiceCost");
  await expectBlockedReason(page, "zh", missing, "FA-41 SC cleared");
}

const NARROW = 390;
const n3 = withFa41({ closingAssets: "870元" });
type Narrow = { name: string; language: Language; theme: Theme };
/** D1326 窄屏: w1 and w2 with their figures, n3 (A1 "870元") in both languages with its reason. */
const matrix: readonly (Narrow & {
  contrast?: DefinedBenefitPlanContrast;
  inputs: DefinedBenefitPlanSampleInputs;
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
  }: { language: Language; contrast: DefinedBenefitPlanContrast; at: string },
) {
  await expectDefinedBenefitPlan(page, language, contrast, at);
  await expectItemLayout(page, RESULT_TABLES, 3, at);
  await expectNoOverflow(page, `${at} at 390 px`);
  await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
    expectOverlay(page, panel, NARROW),
  );
}

/** n3: A1 to fix, the same in ✦'s title and the page's note, and nothing overflowing. */
async function expectFix(page: Page, language: Language, at: string) {
  await expectBlockedReason(page, language, fieldReason(language, "fix", "closingAssets"), at);
  await expectNoOverflow(page, `${at} at 390 px`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-41. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = dbpTexts[language];
  await visible(page.getByRole("heading", { name: t["dbp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await sampleButton(page, language).click();
  await expectDefinedBenefitPlan(page, language, sample, `FA-41 ${language}`);
}

/** At 390 px, the sample in `language`: its three tables fit, the "加：" / "Add: " rows included. */
async function expectSampleFits(page: Page, language: Language, theme: Theme) {
  const at = `FA-41 sample ${language} at 390 px`;
  await dress(page, language, theme);
  await page.setViewportSize({ width: NARROW, height: 844 });
  await expectDefinedBenefitPlan(page, language, sample, at);
  const tables = await page.locator(RESULT_TABLES).all();
  for (const [index, table] of tables.entries()) {
    await expectTableFits(table, `${at} table ${index + 1}`);
  }
}

/**
 * At 390 px, the sample in both languages, then the matrix: whole figures or A1's reason, no
 * break or overflow; then zh and red again.
 */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    await expectSampleFits(page, "zh", "red");
    await expectSampleFits(page, "en", "green");
    if (viewport) await page.setViewportSize(viewport);
    for (const { name, language, theme, contrast, inputs } of matrix) {
      const at = `FA-41 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa41(page, inputs);
      if (contrast) await expectWidest(page, writes, { language, contrast, at });
      else await expectFix(page, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-41 from the list of `host`: the sample, ✦, a, b, d, SC cleared, then the 390 px matrix. */
export async function walkFa41(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/defined-benefit-plan?company=${host}`;
  await openFromList(page, { address, host }, "FA-41", route);
  await expectDefinedBenefitPlan(page, "zh", sample, "FA-41");
  const { profitOrLoss, netInterest, interestCost, interestIncome, closingNetLiability } =
    sample.expected;
  const amounts = [profitOrLoss, netInterest, interestCost, interestIncome, closingNetLiability];
  const quotes = [...amounts.map(money), claimSentence("zh", sample)];
  await interpretStatements(page, guard, "FA-41", quotes, dbpTexts.zh["dbp.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}

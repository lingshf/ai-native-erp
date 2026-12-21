// FAMA-76 (D1310) MA-33, the product-pricing step of the management-accounting walk, by keyboard
// alone: "Open MA-33" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; the nine results VMC 100.00 to gap 8.75. In Chinese, ✦ opened by Enter
// quotes UMC, TC, gap, P1 and TP and all three sentences; Esc returns focus to ✦. m1 → 20 (a)
// lowers P1 under TP; tm → 20 and m1 → 25 (c) close the gap and price at the target; Q → 8000 (d)
// raises the unit cost; clearing TP blocks ✦ naming the target price. At 390 px, w1 in Chinese
// (green) and w2 in English (red): every figure whole, the item column at least 8rem with no word
// broken inside it (D1253 ①), the tables scrolling inside themselves, nothing overflowing, and ✦
// open covering the page; then n3 (m1 "30%") in each language. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma33Contrasts, ma33ProductPricing, type ProductPricingContrast } from "@erp/core/textbook";
import { productPricingFieldText } from "@erp/core/contracts/product-pricing";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectPricing,
  field,
  fieldReason,
  fillMa33,
  ppTexts,
  withPanel,
} from "./product-pricing-gui.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".pp-table";
const sample = ma33ProductPricing;
const { inputs, expected } = sample;

/** Steps 4–7 in Chinese: a, c, d, then an empty TP. */
async function expectContrasts(page: Page) {
  await fillMa33(page, { fullCostMarkup: "20" });
  await expectPricing(page, "zh", ma33Contrasts.lowerFullMarkup, "MA-33 a");
  await fillMa33(page, { fullCostMarkup: "25", targetMargin: "20" });
  await expectPricing(page, "zh", ma33Contrasts.priceAtTarget, "MA-33 c");
  await fillMa33(page, { ...inputs, quantity: "8000" });
  await expectPricing(page, "zh", ma33Contrasts.lowerVolume, "MA-33 d");
  await field(page, "targetPrice").fill("");
  const reason = fieldReason("zh", "missing", "targetPrice");
  await expectBlockedReason(page, "zh", reason, "MA-33 TP cleared");
  await fillMa33(page, inputs);
  await expectPricing(page, "zh", sample, "MA-33 back to the sample");
}

/** At 390 px, n3 (m1 "30%"): no result, and ✦ blocked naming the full-cost markup. */
async function expectNarrowInvalid(page: Page, language: Language) {
  const at = `MA-33 n3 ${language} at 390 px`;
  await field(page, "fullCostMarkup").fill("30%");
  const reason = fieldReason(language, "fix", "fullCostMarkup");
  await expectBlockedReason(page, language, reason, at);
  await expectNoOverflow(page, at);
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page; then n3. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, ProductPricingContrast],
) {
  const at = `MA-33 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fillMa33(page, witness.inputs);
    await expectPricing(page, language, witness, at);
    await expectItemLayout(page, TABLE, 2, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, { language, at: `${at} with ✦` }, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
    await fillMa33(page, inputs);
    await expectNarrowInvalid(page, language);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-33. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = ppTexts[language];
  await visible(page.getByRole("heading", { name: t["pp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["pp.sample"], exact: true }).click();
  await expectPricing(page, language, sample, `MA-33 ${language}`);
}

/** Opens MA-33 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa33(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-33`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/product-pricing"));
  await expectPricing(page, "en", sample, "MA-33");
  assert.ok(!page.url().includes("sample="), "MA-33: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const amounts = [
      expected.unitManufacturingCost,
      expected.targetCost,
      expected.costGap,
      expected.fullCostPlusPrice,
      productPricingFieldText("targetPrice", inputs.targetPrice),
    ];
    const quotes = [...amounts.map(money), ...claimSentences("zh", sample)];
    await interpretStatements(page, writes, "MA-33", quotes, ppTexts.zh["pp.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w1", ma33Contrasts.w1]);
  } finally {
    await dress(page, "en", "red");
  }
  await expectNarrow(page, writes, "en", ["w2", ma33Contrasts.w2]);
}

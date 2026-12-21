// FAMA-76 (D1310): MA-33's page as the GUI tests read it — its fields, the two result tables'
// nine amounts and the claim and detail sentences, each amount written by `money()` (D1228) —
// shared by the teaching-sample E2E (textbook-sample-ma33-gui) and the MA walk
// (textbook-walkthrough-ma33).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingFieldText,
} from "@erp/core/contracts/product-pricing";
import type { ProductPricingContrast, ProductPricingSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { productPricingEn as en } from "../../../web/src/product-pricing/product-pricing-labels-en.ts";
import { productPricingZh as zh } from "../../../web/src/product-pricing/product-pricing-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const ppTexts = { zh, en } as const;
export type Ma33Field = keyof ProductPricingSampleInputs;

export const field = (page: Page, name: Ma33Field) => page.locator(`#pp-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, ppTexts[language]["pp.explain"]);
export const costPlusTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: ppTexts[language]["pp.costPlus"], exact: true });
export const targetCostingTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: ppTexts[language]["pp.targetCosting"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa33(page: Page, inputs: Partial<ProductPricingSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma33Field).fill(value);
}

/** The nine inputs read back from the page. */
export async function expectMa33Inputs(page: Page, inputs: ProductPricingSampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma33Field).inputValue(), value, `${at}: ${name}`);
}

/** The claim sentences and the detail sentence of `language` for the case, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: ProductPricingContrast) {
  const targetPrice = productPricingFieldText("targetPrice", inputs.targetPrice);
  const figures = productPricingClaimFigures(expected, targetPrice, money);
  return productPricingClaimText(language, expected.claims, figures);
}

/** Each table's amounts in row order: VMC … P2, then TP … gap with TP the normalised input. */
export function pricingRows({ inputs, expected }: ProductPricingContrast) {
  return {
    costPlus: [
      expected.unitVariableCost,
      expected.unitFixedOverhead,
      expected.unitManufacturingCost,
      expected.fullCostPlusPrice,
      expected.variableCostPlusPrice,
    ],
    targetCosting: [
      productPricingFieldText("targetPrice", inputs.targetPrice),
      expected.unitTargetProfit,
      expected.targetCost,
      expected.costGap,
    ],
  };
}

/** Both tables show exactly the case's nine amounts, and the sentences are its three. */
export async function expectPricing(
  page: Page,
  language: Language,
  pricing: ProductPricingContrast,
  at: string,
) {
  const rows = pricingRows(pricing);
  const costPlus = costPlusTable(page, language);
  await visible(costPlus);
  const costCells = await costPlus.locator("td.num").allTextContents();
  assert.deepEqual(costCells, rows.costPlus.map(money), `${at}: cost-plus pricing`);
  const target = targetCostingTable(page, language);
  const targetCells = await target.locator("td.num").allTextContents();
  assert.deepEqual(targetCells, rows.targetCosting.map(money), `${at}: target costing`);
  const claims = await page.locator(".pp-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, pricing), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma33Field) {
  const t = ppTexts[language];
  const text = t[kind === "fix" ? "pp.fixField" : "pp.missingField"];
  return text.replace("{field}", t[`pp.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it; no result is shown. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.pp-note").getByText(reason, { exact: true }));
  assert.equal(await costPlusTable(page, language).count(), 0, `${at}: no result`);
}

/** ✦ opened by keyboard without sending, `whileOpen` checked, then Esc with focus back on ✦. */
export async function withPanel(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  whileOpen: (panel: Locator) => Promise<void>,
) {
  const star = opener(page, language);
  await writes.unchanged(at, async () => {
    await activate(page, star);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(star), `${at}: focus returns to ✦`);
}

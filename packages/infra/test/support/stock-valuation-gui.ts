// FAMA-72 (D1290): MA-31's page as the GUI tests read it — its fields, the valuation table's four
// amounts, the two claim sentences and the whole-set rule's text, each amount written by `money()`
// (D1228) — shared by the teaching-sample E2E (textbook-sample-ma31-gui) and the MA walk
// (textbook-walkthrough-ma31).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationFieldText,
} from "@erp/core/contracts/stock-valuation";
import type { StockValuationContrast, StockValuationSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { stockValuationEn as en } from "../../../web/src/stock-valuation/stock-valuation-labels-en.ts";
import { stockValuationZh as zh } from "../../../web/src/stock-valuation/stock-valuation-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const svTexts = { zh, en } as const;
export type Ma31Field = keyof StockValuationSampleInputs;

export const field = (page: Page, name: Ma31Field) => page.locator(`#sv-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, svTexts[language]["sv.explain"]);
export const valuationTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: svTexts[language]["sv.valuationTable"], exact: true });

/** Types the four inputs in Tab order. */
export async function fillMa31(page: Page, inputs: StockValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma31Field).fill(value);
}

/** The four inputs read back from the page. */
export async function expectMa31Inputs(page: Page, inputs: StockValuationSampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma31Field).inputValue(), value, `${at}: ${name}`);
}

/** The claim sentences of `language` for the case, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: StockValuationContrast) {
  const typed = {
    growthRate: stockValuationFieldText(inputs.growthRate),
    requiredReturn: stockValuationFieldText(inputs.requiredReturn),
    price: stockValuationFieldText(inputs.price),
  };
  const figures = stockValuationClaimFigures(expected, typed, money);
  return stockValuationClaimText(language, expected.claims, figures);
}

/** The table shows exactly the case's D1, V, P and D, and the claims are its two sentences. */
export async function expectValuation(
  page: Page,
  language: Language,
  valuation: StockValuationContrast,
  at: string,
) {
  const table = valuationTable(page, language);
  await visible(table);
  const { expected, inputs } = valuation;
  const price = stockValuationFieldText(inputs.price);
  const rows = [expected.nextDividend, expected.shareValue, price, expected.valueLessPrice];
  assert.deepEqual(await table.locator("td.num").allTextContents(), rows.map(money), at);
  const claims = await page.locator(".sv-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, valuation), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma31Field) {
  const t = svTexts[language];
  const text = t[kind === "fix" ? "sv.fixField" : "sv.missingField"];
  return text.replace("{field}", t[`sv.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.sv-note").getByText(reason, { exact: true }));
}

/** n4: no table, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = svTexts[language];
  assert.equal(await valuationTable(page, language).count(), 0, `${at}: no table`);
  const rules = await page.locator("ul.sv-rules li").allTextContents();
  assert.deepEqual(rules, [t["sv.rule.growth_not_below_return"]], `${at}: the rule`);
  await expectBlockedReason(page, language, t["sv.outOfScope"], at);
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

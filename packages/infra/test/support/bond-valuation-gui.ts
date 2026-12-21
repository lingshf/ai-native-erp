// FAMA-71 (D1285): MA-30's page as the GUI tests read it — its fields, the valuation table's six
// amounts and the two claim sentences, each amount written by `money()` (D1228) — shared by the
// teaching-sample E2E (textbook-sample-ma30-gui) and the MA walk (textbook-walkthrough-ma30).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  bondValuationClaimFigures,
  bondValuationClaimText,
} from "@erp/core/contracts/bond-valuation";
import type {
  BondValuationContrast,
  BondValuationExpectation,
  BondValuationSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { bondValuationEn as en } from "../../../web/src/bond-valuation/bond-valuation-labels-en.ts";
import { bondValuationZh as zh } from "../../../web/src/bond-valuation/bond-valuation-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const bvTexts = { zh, en } as const;
export type Ma30Field = keyof BondValuationSampleInputs;

export const field = (page: Page, name: Ma30Field) => page.locator(`#bv-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, bvTexts[language]["bv.explain"]);
export const valuationTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: bvTexts[language]["bv.valuationTable"], exact: true });

/** Types the five inputs in Tab order. */
export async function fillMa30(page: Page, inputs: BondValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma30Field).fill(value);
}

/** The five inputs read back from the page. */
export async function expectMa30Inputs(page: Page, inputs: BondValuationSampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma30Field).inputValue(), value, `${at}: ${name}`);
}

/** The table's rows I, PVI, PVM, V, P and D, top to bottom; P is the input. */
const figureCells = (e: BondValuationExpectation, price: string) =>
  [
    e.annualInterest,
    e.interestPresentValue,
    e.principalPresentValue,
    e.bondValue,
    price,
    e.valueLessPrice,
  ].map(money);

/** The pricing and decision sentences of `language` for the case, amounts by `money()`. */
export const claimSentences = (language: Language, { inputs, expected }: BondValuationContrast) =>
  bondValuationClaimText(
    language,
    expected.claims,
    bondValuationClaimFigures(expected, inputs, money),
  );

/** The table shows exactly the case's six amounts, and the claims are its two sentences. */
export async function expectValuation(
  page: Page,
  language: Language,
  valuation: BondValuationContrast,
  at: string,
) {
  const table = valuationTable(page, language);
  await visible(table);
  const cells = await table.locator("td.num").allTextContents();
  assert.deepEqual(cells, figureCells(valuation.expected, valuation.inputs.price), at);
  const claims = await page.locator(".bv-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, valuation), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma30Field) {
  const t = bvTexts[language];
  const text = t[kind === "fix" ? "bv.fixField" : "bv.missingField"];
  return text.replace("{field}", t[`bv.${name}`]);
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
  await visible(page.locator("p.bv-note").getByText(reason, { exact: true }));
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

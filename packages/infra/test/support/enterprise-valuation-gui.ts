// FAMA-73 (D1299): MA-32's page as the GUI tests read it — its fields, the valuation table's nine
// amounts, the two claim sentences and the whole-set rule's text, each amount written by `money()`
// (D1228) — shared by the teaching-sample E2E (textbook-sample-ma32-gui) and the MA walk
// (textbook-walkthrough-ma32).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationFieldText,
} from "@erp/core/contracts/enterprise-valuation";
import type {
  EnterpriseValuationContrast,
  EnterpriseValuationSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { enterpriseValuationEn as en } from "../../../web/src/enterprise-valuation/enterprise-valuation-labels-en.ts";
import { enterpriseValuationZh as zh } from "../../../web/src/enterprise-valuation/enterprise-valuation-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const evTexts = { zh, en } as const;
export type Ma32Field = keyof EnterpriseValuationSampleInputs;

export const field = (page: Page, name: Ma32Field) => page.locator(`#ev-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, evTexts[language]["ev.explain"]);
export const valuationTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: evTexts[language]["ev.valuationTable"], exact: true });

/** Types the six inputs in Tab order. */
export async function fillMa32(page: Page, inputs: EnterpriseValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma32Field).fill(value);
}

/** The six inputs read back from the page. */
export async function expectMa32Inputs(
  page: Page,
  inputs: EnterpriseValuationSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma32Field).inputValue(), value, `${at}: ${name}`);
}

/** The claim sentences of `language` for the case, amounts by `money()`. */
export function claimSentences(
  language: Language,
  { inputs, expected }: EnterpriseValuationContrast,
) {
  const netDebt = enterpriseValuationFieldText(inputs.netDebt);
  const figures = enterpriseValuationClaimFigures(expected, netDebt, money);
  return enterpriseValuationClaimText(language, expected.claims, figures);
}

/** The table's nine amounts in row order, PV1 … Q, with ND the normalised input. */
export function valuationRows({ inputs, expected }: EnterpriseValuationContrast) {
  return [
    expected.presentValue1,
    expected.presentValue2,
    expected.presentValue3,
    expected.forecastPresentValue,
    expected.terminalValue,
    expected.terminalPresentValue,
    expected.entityValue,
    enterpriseValuationFieldText(inputs.netDebt),
    expected.equityValue,
  ];
}

/** The table shows exactly the case's nine amounts, and the claims are its two sentences. */
export async function expectValuation(
  page: Page,
  language: Language,
  valuation: EnterpriseValuationContrast,
  at: string,
) {
  const table = valuationTable(page, language);
  await visible(table);
  const cells = await table.locator("td.num").allTextContents();
  assert.deepEqual(cells, valuationRows(valuation).map(money), at);
  const claims = await page.locator(".ev-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, valuation), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma32Field) {
  const t = evTexts[language];
  const text = t[kind === "fix" ? "ev.fixField" : "ev.missingField"];
  return text.replace("{field}", t[`ev.${name}`]);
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
  await visible(page.locator("p.ev-note").getByText(reason, { exact: true }));
}

/** n4: no table, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = evTexts[language];
  assert.equal(await valuationTable(page, language).count(), 0, `${at}: no table`);
  const rules = await page.locator("ul.ev-rules li").allTextContents();
  assert.deepEqual(rules, [t["ev.rule.growth_not_below_wacc"]], `${at}: the rule`);
  await expectBlockedReason(page, language, t["ev.outOfScope"], at);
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

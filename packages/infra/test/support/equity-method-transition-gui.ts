// FAMA-86 (D1331): FA-42's page as the GUI tests read it — its ten inputs, the disposal, initial
// cost, adjusted carrying amount and earnings tables, the two claim sentences and the whole-set
// rules' text, each amount written by `money()` (D1228) — shared by the teaching-sample E2E
// (textbook-sample-fa42-gui) and the FA walk (textbook-walkthrough-fa42).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type EquityMethodTransitionField,
  type EquityMethodTransitionRuleCode,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionFieldText,
} from "@erp/core/contracts/equity-method-transition";
import type {
  EquityMethodTransitionContrast,
  EquityMethodTransitionSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { equityMethodTransitionEn as en } from "../../../web/src/equity-method-transition/equity-method-transition-labels-en.ts";
import { equityMethodTransitionZh as zh } from "../../../web/src/equity-method-transition/equity-method-transition-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const emtTexts = { zh, en } as const;

export const field = (page: Page, name: EquityMethodTransitionField) =>
  page.locator(`#emt-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, emtTexts[language]["emt.explain"]);
/** The sample button, which refills all ten inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: emtTexts[language]["emt.sample"], exact: true });
type TableKey = "emt.disposal" | "emt.initialCost" | "emt.adjusted" | "emt.earnings";
const TABLES: readonly TableKey[] = [
  "emt.disposal",
  "emt.initialCost",
  "emt.adjusted",
  "emt.earnings",
];
const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: emtTexts[language][key], exact: true });
/** 追溯调整后的账面价值 / the adjusted carrying amount. */
export const adjustedTable = (page: Page, language: Language) =>
  table(page, language, "emt.adjusted");
/** The four result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".emt-table";

/** Types the values given, in Tab order. */
export async function fillFa42(page: Page, inputs: Partial<EquityMethodTransitionSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as EquityMethodTransitionField).fill(value);
}

/** The ten inputs read back from the page. */
export async function expectFa42Inputs(
  page: Page,
  inputs: EquityMethodTransitionSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs)) {
    const shown = await field(page, name as EquityMethodTransitionField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The two claim sentences, amounts by `money()`. */
export function claimSentences(
  language: Language,
  { inputs, expected }: EquityMethodTransitionContrast,
) {
  const disposalProceeds = equityMethodTransitionFieldText(inputs.disposalProceeds);
  const figures = equityMethodTransitionClaimFigures({ ...expected, disposalProceeds }, money);
  return equityMethodTransitionClaimText(language, expected.claims, figures);
}

/** Each table's amounts, top to bottom: inputs to the cent, the rest from the expectation. */
export function tableCells({ inputs, expected: e }: EquityMethodTransitionContrast) {
  const typed = (name: EquityMethodTransitionField) =>
    equityMethodTransitionFieldText(inputs[name]);
  const disposal = [typed("disposalProceeds"), e.disposedCarryingAmount, e.disposalGain];
  const initialCost = [
    typed("originalCost"),
    e.disposedCarryingAmount,
    e.remainingCost,
    e.retainedFairShare,
    e.costLessShare,
    e.costAdjustment,
  ];
  const adjusted = [
    e.remainingCost,
    e.costAdjustment,
    e.priorShare,
    e.currentShare,
    e.ociShare,
    e.adjustedCarryingAmount,
  ];
  const earnings = [
    e.retainedEarningsAdjustment,
    e.surplusReserve,
    e.undistributedProfit,
    e.disposalGain,
    e.currentShare,
    e.investmentIncome,
  ];
  return [disposal, initialCost, adjusted, earnings].map((cells) => cells.map(money));
}

/** The page shows exactly the case's four tables and its two claim sentences, and no rule. */
export async function expectEquityMethodTransition(
  page: Page,
  language: Language,
  contrast: EquityMethodTransitionContrast,
  at: string,
) {
  const t = emtTexts[language];
  await visible(adjustedTable(page, language));
  const expected = tableCells(contrast);
  for (const [index, key] of TABLES.entries()) {
    const cells = await table(page, language, key).locator("tbody td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".emt-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
  assert.equal(await page.locator("ul.emt-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: EquityMethodTransitionField,
) {
  const t = emtTexts[language];
  const text = t[kind === "fix" ? "emt.fixField" : "emt.missingField"];
  return text.replace("{field}", t[`emt.${name}`]);
}

/** ✦ blocked for `reason`, with no result table: its title and the page's note both say it. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.emt-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: EquityMethodTransitionRuleCode,
  at: string,
) {
  const t = emtTexts[language];
  await visible(page.locator("ul.emt-rules li").first());
  const rules = await page.locator("ul.emt-rules li").allTextContents();
  assert.deepEqual(rules, [t[`emt.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".emt-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["emt.outOfScope"], at);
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

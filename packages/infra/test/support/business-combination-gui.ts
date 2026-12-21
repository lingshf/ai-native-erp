// FAMA-79 (D1315): FA-39's page as the GUI tests read it — its type select and five numbers, the
// cost or initial-cost table, the combination-date entry and the two claim sentences, each amount
// written by `money()` (D1228) — shared by the teaching-sample E2E (textbook-sample-fa39-gui) and
// the FA walk (textbook-walkthrough-fa39).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type BusinessCombinationField,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
} from "@erp/core/contracts/business-combination";
import type {
  BusinessCombinationContrast,
  BusinessCombinationSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { businessCombinationEn as en } from "../../../web/src/business-combination/business-combination-labels-en.ts";
import { businessCombinationZh as zh } from "../../../web/src/business-combination/business-combination-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const bcmTexts = { zh, en } as const;

export const field = (page: Page, name: BusinessCombinationField) => page.locator(`#bcm-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, bcmTexts[language]["bcm.explain"]);
type TableKey = "bcm.costTable" | "bcm.initialTable" | "bcm.entryTable";
const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: bcmTexts[language][key], exact: true });
/** The type's own table: 合并成本与商誉, or 初始投资成本与差额 under common control. */
const measurementKey = ({ expected }: BusinessCombinationContrast): TableKey =>
  expected.controlType === "nonCommon" ? "bcm.costTable" : "bcm.initialTable";
export const measurementTable = (
  page: Page,
  language: Language,
  combination: BusinessCombinationContrast,
) => table(page, language, measurementKey(combination));
export const entryTable = (page: Page, language: Language) =>
  table(page, language, "bcm.entryTable");
/** The result tables at 390 px: the type's table and the entry. */
export const RESULT_TABLES = ".bcm-table, .bcm-entry-table";

/** Chooses the type and types the numbers given, in Tab order. */
export async function fillFa39(page: Page, inputs: Partial<BusinessCombinationSampleInputs>) {
  for (const [name, value] of Object.entries(inputs)) {
    const control = field(page, name as BusinessCombinationField);
    if (name === "controlType") await control.selectOption(value);
    else await control.fill(value);
  }
}

/** The six inputs read back from the page. */
export async function expectFa39Inputs(
  page: Page,
  inputs: BusinessCombinationSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs)) {
    const shown = await field(page, name as BusinessCombinationField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The type sentence, then where the difference goes, amounts by `money()`. */
export function claimSentences(
  language: Language,
  { inputs, expected }: BusinessCombinationContrast,
) {
  const claimInputs = businessCombinationClaimInputs(inputs);
  const figures = businessCombinationClaimFigures(expected, claimInputs, money);
  return businessCombinationClaimText(language, expected.claims, figures);
}

/** The type's amount column: C, SF, GW, BG, NCI; or SB, C, D, KR, RE, KA under common control. */
export function measurementCells({ inputs, expected: e }: BusinessCombinationContrast) {
  const paid = businessCombinationClaimInputs(inputs).consideration;
  const amounts =
    e.controlType === "nonCommon"
      ? [paid, e.fairShare, e.goodwill, e.bargainGain, e.nonControllingInterest]
      : [e.bookShare, paid, e.difference, e.premiumReduced, e.retainedReduced, e.premiumAdded];
  return amounts.map((amount) => money(amount ?? ""));
}

/** The entry's rows as Dr/Cr, account and amount, the zero extra lines already left out. */
export function entryCells(language: Language, { expected }: BusinessCombinationContrast) {
  const t = bcmTexts[language];
  return expected.entries.map(({ side, account, amount }) => [
    t[`bcm.side.${side}`],
    t[`bcm.account.${account}`],
    money(amount),
  ]);
}

/** The page shows exactly the case's own table, its entry and its two sentences. */
export async function expectBusinessCombination(
  page: Page,
  language: Language,
  combination: BusinessCombinationContrast,
  at: string,
) {
  const t = bcmTexts[language];
  const own = measurementKey(combination);
  const measured = table(page, language, own);
  await visible(measured);
  const amounts = await measured.locator("tbody td.num").allTextContents();
  assert.deepEqual(amounts, measurementCells(combination), `${at}: ${t[own]}`);
  const other = own === "bcm.costTable" ? "bcm.initialTable" : "bcm.costTable";
  assert.equal(await table(page, language, other).count(), 0, `${at}: no ${t[other]}`);
  const rows = await entryTable(page, language)
    .locator("tbody tr")
    .evaluateAll((all) =>
      all.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
  assert.deepEqual(rows, entryCells(language, combination), `${at}: the entry`);
  const claims = await page.locator(".bcm-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, combination), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: BusinessCombinationField,
) {
  const t = bcmTexts[language];
  const text = t[kind === "fix" ? "bcm.fixField" : "bcm.missingField"];
  return text.replace("{field}", t[`bcm.${name}`]);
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
  await visible(page.locator("p.bcm-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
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

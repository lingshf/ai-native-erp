// FAMA-84 (D1326): FA-41's page as the GUI tests read it — its eight amounts, the obligation, plan
// assets and net liability tables, the remeasurement sentence and the whole-set rules' text, each
// amount written by `money()` (D1228) — shared by the teaching-sample E2E
// (textbook-sample-fa41-gui) and the FA walk (textbook-walkthrough-fa41).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type DefinedBenefitPlanField,
  type DefinedBenefitPlanRuleCode,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanFieldText,
} from "@erp/core/contracts/defined-benefit-plan";
import type {
  DefinedBenefitPlanContrast,
  DefinedBenefitPlanSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { definedBenefitPlanEn as en } from "../../../web/src/defined-benefit-plan/defined-benefit-plan-labels-en.ts";
import { definedBenefitPlanZh as zh } from "../../../web/src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const dbpTexts = { zh, en } as const;

export const field = (page: Page, name: DefinedBenefitPlanField) => page.locator(`#dbp-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, dbpTexts[language]["dbp.explain"]);
/** The sample button, which refills all eight inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: dbpTexts[language]["dbp.sample"], exact: true });
type TableKey = "dbp.obligation" | "dbp.assets" | "dbp.netLiability";
const TABLES: readonly TableKey[] = ["dbp.obligation", "dbp.assets", "dbp.netLiability"];
const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: dbpTexts[language][key], exact: true });
/** 设定受益义务 / Defined benefit obligation. */
export const obligationTable = (page: Page, language: Language) =>
  table(page, language, "dbp.obligation");
/** The three result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".dbp-table";

/** Types the amounts given, in Tab order. */
export async function fillFa41(page: Page, inputs: Partial<DefinedBenefitPlanSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as DefinedBenefitPlanField).fill(value);
}

/** The eight inputs read back from the page. */
export async function expectFa41Inputs(
  page: Page,
  inputs: DefinedBenefitPlanSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs)) {
    const shown = await field(page, name as DefinedBenefitPlanField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The remeasurement sentence, amounts by `money()`. */
export function claimSentence(language: Language, { expected }: DefinedBenefitPlanContrast) {
  const figures = definedBenefitPlanClaimFigures(expected, money);
  return definedBenefitPlanClaimText(language, expected.claims, figures);
}

/** Each table's amounts, top to bottom: inputs to the cent, the rest from the expectation. */
export function tableCells({ inputs, expected: e }: DefinedBenefitPlanContrast) {
  const typed = (name: DefinedBenefitPlanField) => definedBenefitPlanFieldText(inputs[name]);
  const obligation = [
    typed("openingObligation"),
    typed("currentServiceCost"),
    e.interestCost,
    typed("benefitsPaid"),
    e.expectedObligation,
    typed("closingObligation"),
    e.actuarialLoss,
  ];
  const assets = [
    typed("openingAssets"),
    e.interestIncome,
    typed("contributions"),
    typed("benefitsPaid"),
    e.expectedAssets,
    typed("closingAssets"),
    e.returnExcludingInterest,
  ];
  const netLiability = [
    e.openingNetLiability,
    typed("currentServiceCost"),
    e.netInterest,
    e.profitOrLoss,
    e.otherComprehensiveIncome,
    typed("contributions"),
    e.closingNetLiability,
  ];
  return [obligation, assets, netLiability].map((cells) => cells.map(money));
}

/** The page shows exactly the case's three tables and its remeasurement sentence, and no rule. */
export async function expectDefinedBenefitPlan(
  page: Page,
  language: Language,
  contrast: DefinedBenefitPlanContrast,
  at: string,
) {
  const t = dbpTexts[language];
  await visible(obligationTable(page, language));
  const expected = tableCells(contrast);
  for (const [index, key] of TABLES.entries()) {
    const cells = await table(page, language, key).locator("tbody td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".dbp-claim").allTextContents();
  assert.deepEqual(claims, [claimSentence(language, contrast)], `${at}: the claim`);
  assert.equal(await page.locator("ul.dbp-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: DefinedBenefitPlanField,
) {
  const t = dbpTexts[language];
  const text = t[kind === "fix" ? "dbp.fixField" : "dbp.missingField"];
  return text.replace("{field}", t[`dbp.${name}`]);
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
  await visible(page.locator("p.dbp-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: DefinedBenefitPlanRuleCode,
  at: string,
) {
  const t = dbpTexts[language];
  await visible(page.locator("ul.dbp-rules li").first());
  const rules = await page.locator("ul.dbp-rules li").allTextContents();
  assert.deepEqual(rules, [t[`dbp.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".dbp-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["dbp.outOfScope"], at);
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

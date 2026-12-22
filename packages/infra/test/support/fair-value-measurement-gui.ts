// FAMA-82 (D1321): FA-40's page as the GUI tests read it — its principal-market select and six
// amounts, the two markets' comparison, the measurement, the basis sentence and the whole-set
// rules' text, each amount written by `money()` (D1228) — shared by the teaching-sample E2E
// (textbook-sample-fa40-gui) and the FA walk (textbook-walkthrough-fa40).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type FairValueMeasurementField,
  type FairValueMeasurementRuleCode,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementFieldText,
  fairValueMeasurementMarkets,
} from "@erp/core/contracts/fair-value-measurement";
import type {
  FairValueMeasurementContrast,
  FairValueMeasurementSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { fairValueMeasurementEn as en } from "../../../web/src/fair-value-measurement/fair-value-measurement-labels-en.ts";
import { fairValueMeasurementZh as zh } from "../../../web/src/fair-value-measurement/fair-value-measurement-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const fvmTexts = { zh, en } as const;

export const field = (page: Page, name: FairValueMeasurementField) => page.locator(`#fvm-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, fvmTexts[language]["fvm.explain"]);
/** The sample button, which refills all seven inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: fvmTexts[language]["fvm.sample"], exact: true });
type TableKey = "fvm.comparison" | "fvm.measurement";
const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: fvmTexts[language][key], exact: true });
/** 两个市场的比较 / The two markets. */
export const comparisonTable = (page: Page, language: Language) =>
  table(page, language, "fvm.comparison");
/** Both result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".fvm-table";

/** Chooses the principal market and types the amounts given, in Tab order. */
export async function fillFa40(page: Page, inputs: Partial<FairValueMeasurementSampleInputs>) {
  for (const [name, value] of Object.entries(inputs)) {
    const control = field(page, name as FairValueMeasurementField);
    if (name === "principalMarket") await control.selectOption(value);
    else await control.fill(value);
  }
}

/** The seven inputs read back from the page. */
export async function expectFa40Inputs(
  page: Page,
  inputs: FairValueMeasurementSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs)) {
    const shown = await field(page, name as FairValueMeasurementField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The basis sentence, amounts by `money()`. */
export function claimSentence(
  language: Language,
  { inputs, expected }: FairValueMeasurementContrast,
) {
  const figures = fairValueMeasurementClaimFigures(expected, inputs, money);
  return fairValueMeasurementClaimText(language, expected.claims, figures);
}

/** The comparison's cells row by row, market A then B: P, T, C from the input, then N and F. */
export function comparisonCells({ inputs, expected }: FairValueMeasurementContrast) {
  const typed = (name: FairValueMeasurementField) =>
    fairValueMeasurementFieldText(name, inputs[name]);
  const rows = [
    (m: "A" | "B") => typed(`price${m}`),
    (m: "A" | "B") => typed(`transactionCost${m}`),
    (m: "A" | "B") => typed(`transportCost${m}`),
    (m: "A" | "B") => expected[`net${m}`],
    (m: "A" | "B") => expected[`priceLessTransport${m}`],
  ];
  return rows.flatMap((row) => fairValueMeasurementMarkets.map((market) => money(row(market))));
}

/** The measurement's values: the market used, the basis and the fair value. */
export function measurementCells(language: Language, contrast: FairValueMeasurementContrast) {
  const t = fvmTexts[language];
  const { inputs, expected } = contrast;
  const basis = inputs.principalMarket === "none" ? "mostAdvantageous" : "principal";
  return [t[`fvm.market.${expected.market}`], t[`fvm.basis.${basis}`], money(expected.fairValue)];
}

/** The page shows exactly the case's two tables and its basis sentence, and no rule. */
export async function expectFairValueMeasurement(
  page: Page,
  language: Language,
  contrast: FairValueMeasurementContrast,
  at: string,
) {
  const t = fvmTexts[language];
  const comparison = comparisonTable(page, language);
  await visible(comparison);
  const cells = await comparison.locator("tbody td.num").allTextContents();
  assert.deepEqual(cells, comparisonCells(contrast), `${at}: ${t["fvm.comparison"]}`);
  const measured = await table(page, language, "fvm.measurement")
    .locator("tbody td.num")
    .allTextContents();
  assert.deepEqual(
    measured,
    measurementCells(language, contrast),
    `${at}: ${t["fvm.measurement"]}`,
  );
  const claims = await page.locator(".fvm-claim").allTextContents();
  assert.deepEqual(claims, [claimSentence(language, contrast)], `${at}: the claim`);
  assert.equal(await page.locator("ul.fvm-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: FairValueMeasurementField,
) {
  const t = fvmTexts[language];
  const text = t[kind === "fix" ? "fvm.fixField" : "fvm.missingField"];
  return text.replace("{field}", t[`fvm.${name}`]);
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
  await visible(page.locator("p.fvm-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: FairValueMeasurementRuleCode,
  at: string,
) {
  const t = fvmTexts[language];
  await visible(page.locator("ul.fvm-rules li").first());
  const rules = await page.locator("ul.fvm-rules li").allTextContents();
  assert.deepEqual(rules, [t[`fvm.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".fvm-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["fvm.outOfScope"], at);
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

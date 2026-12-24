// FAMA-93 (D1348): MA-43's page as the GUI tests read it — its thirteen fields, the options and
// lowest-cost tables, the two claim sentences, the tie and rounding footnotes and the whole-set
// rules' text, each figure written by `money()` (D1228) — shared by the teaching-sample E2E
// (textbook-sample-ma43-gui) and the MA walk (textbook-walkthrough-ma43). The ✦ panel helper and
// the blocked-reason check are as working-capital-financing-gui.ts.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type SafetyStockRuleCode,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockMethodText,
} from "@erp/core/contracts/safety-stock";
import type { SafetyStockContrast, SafetyStockSampleInputs } from "@erp/core/textbook";
import { safetyStockZh as zh } from "../../../web/src/safety-stock/safety-stock-labels.ts";
import { safetyStockEn as en } from "../../../web/src/safety-stock/safety-stock-labels-en.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { money } from "./textbook-walkthrough.ts";

export const ssTexts = { zh, en } as const;
export type Ma43Field = keyof SafetyStockSampleInputs;
/** The sample and every contrast fix both tables. */
export type Ma43Case = SafetyStockContrast;

export const field = (page: Page, name: Ma43Field) => page.locator(`#ss-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, ssTexts[language]["ss.explain"]);
/** The sample button, which refills all thirteen inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: ssTexts[language]["ss.sample"], exact: true });

const tableKeys = ["ss.optionsTable", "ss.lowestTable"] as const;
type TableKey = (typeof tableKeys)[number];
/** One of the two tables, named by its title. */
export const resultTable = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: ssTexts[language][key], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa43(page: Page, inputs: Partial<SafetyStockSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma43Field).fill(value);
}

/** The thirteen inputs read back from the page. */
export async function expectMa43Inputs(page: Page, inputs: SafetyStockSampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma43Field).inputValue(), value, `${at}: ${name}`);
}

/** A figure as the page prints it, grouped by `money()`; no figure on this page is negative. */
export const shown = (value: string) => money(value);

const figuresOf = ({ inputs, expected }: Ma43Case) =>
  safetyStockClaimFigures(expected, inputs, shown);

/** The page's two sentences, safetyStock then stockout, figures as the page groups them. */
export const claimSentences = (language: Language, contrast: Ma43Case): string[] => [
  ...safetyStockClaimText(language, contrast.expected.claims, figuresOf(contrast)),
];

/** The answer's sentences: the method sentence, then the page's two. */
export const answerSentences = (language: Language, contrast: Ma43Case): string[] => [
  safetyStockMethodText(language, figuresOf(contrast)),
  ...claimSentences(language, contrast),
];

/** Every body row of `table`: its row header, then its cells. */
async function readRows(table: Locator) {
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
}

const lowestKeys = [
  "safetyStock",
  "reorderPoint",
  "expectedShortage",
  "stockoutCost",
  "carryingCost",
  "totalCost",
] as const;

/** Both tables' rows with the task book's row names, in the page's language. */
export function tableRows(language: Language, { expected }: Ma43Case) {
  const t = ssTexts[language];
  const { options, lowestIndex, lowest, meanDemand } = expected;
  const marked = (value: string, index: number) =>
    index === lowestIndex ? t["ss.lowest"].replace("{value}", shown(value)) : shown(value);
  return {
    options: options.map((option, index) => [
      marked(option.safetyStock, index),
      shown(option.stockoutCost),
      shown(option.carryingCost),
      shown(option.totalCost),
    ]),
    lowest: [
      [t["ss.row.meanDemand"], shown(meanDemand)],
      ...lowestKeys.map((key) => [t[`ss.row.${key}`], shown(lowest[key])]),
    ],
  };
}

/** Both tables row by row, the two sentences verbatim, the tie footnote iff tied, rounding. */
export async function expectResult(page: Page, language: Language, contrast: Ma43Case, at: string) {
  const t = ssTexts[language];
  const rows = tableRows(language, contrast);
  const [options, lowest] = tableKeys.map((key) => resultTable(page, language, key));
  await visible(options);
  assert.deepEqual(await readRows(options), rows.options, `${at}: ${t["ss.optionsTable"]}`);
  assert.deepEqual(await readRows(lowest), rows.lowest, `${at}: ${t["ss.lowestTable"]}`);
  const claims = await page.locator("p.ss-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the sentences`);
  const notes = await page.locator("p.ss-note").allTextContents();
  assert.equal(notes.includes(t["ss.tie"]), contrast.expected.tie, `${at}: the tie footnote`);
  assert.ok(notes.includes(t["ss.rounding"]), `${at}: the rounding footnote`);
}

/**
 * D1343 / D1344, at 390 px: with the sample neither table scrolls sideways inside its frame; with
 * the extreme inputs w (`extremes`) a table may, but only inside its scroll-hint frame.
 */
export async function expectTableFrames(page: Page, at: string, extremes: boolean) {
  const frames = await page.locator(".ss-table").evaluateAll((tables) =>
    tables.map((table) => {
      const wrap = table.closest(".grid-wrap") as HTMLElement;
      return {
        table: table.getAttribute("aria-label"),
        scroll: wrap.scrollWidth,
        client: wrap.clientWidth,
        hint: wrap.classList.contains("scroll-hint"),
        overflowX: getComputedStyle(wrap).overflowX,
      };
    }),
  );
  assert.equal(frames.length, tableKeys.length, `${at}: the two table frames`);
  for (const frame of frames) {
    const json = JSON.stringify(frame);
    if (!extremes) assert.ok(frame.scroll <= frame.client, `${at}: a table scrolls ${json}`);
    else assert.ok(frame.hint && /auto|scroll/.test(frame.overflowX), `${at}: a frame ${json}`);
  }
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma43Field) {
  const t = ssTexts[language];
  const text = t[kind === "fix" ? "ss.fixField" : "ss.missingField"];
  return text.replace("{field}", t[`ss.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it; no table is shown. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.ss-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".ss-table").count(), 0, `${at}: no table`);
}

/** A whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: SafetyStockRuleCode,
  at: string,
) {
  const t = ssTexts[language];
  await visible(page.locator("ul.ss-rules li").first());
  const rules = await page.locator("ul.ss-rules li").allTextContents();
  assert.deepEqual(rules, [t[`ss.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.ss-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["ss.outOfScope"], at);
}

// FAMA-91 (D1341): MA-42's page as the GUI tests read it — its six fields, the long-term sources
// and trough and peak tables, the two claim sentences and the whole-set rules' text, each figure
// written by `money()` (D1228) — shared by the teaching-sample E2E (textbook-sample-ma42-gui) and
// the MA walk (textbook-walkthrough-ma42).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type WorkingCapitalFinancingRuleCode,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingFieldText,
  workingCapitalFinancingMethodText,
  workingCapitalFinancingSourceFields,
} from "@erp/core/contracts/working-capital-financing";
import type {
  WorkingCapitalFinancingContrast,
  WorkingCapitalFinancingSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { workingCapitalFinancingZh as zh } from "../../../web/src/working-capital-financing/working-capital-financing-labels.ts";
import { workingCapitalFinancingEn as en } from "../../../web/src/working-capital-financing/working-capital-financing-labels-en.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const wcfTexts = { zh, en } as const;
export type Ma42Field = keyof WorkingCapitalFinancingSampleInputs;
/** The sample and every contrast fix both tables. */
export type Ma42Case = WorkingCapitalFinancingContrast;

export const field = (page: Page, name: Ma42Field) => page.locator(`#wcf-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, wcfTexts[language]["wcf.explain"]);
/** The sample button, which refills all six inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: wcfTexts[language]["wcf.sample"], exact: true });

const tableKeys = ["wcf.sourcesTable", "wcf.pointsTable"] as const;
type TableKey = (typeof tableKeys)[number];
/** One of the two tables, named by its title. */
export const resultTable = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: wcfTexts[language][key], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa42(page: Page, inputs: Partial<WorkingCapitalFinancingSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma42Field).fill(value);
}

/** The six inputs read back from the page. */
export async function expectMa42Inputs(
  page: Page,
  inputs: WorkingCapitalFinancingSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma42Field).inputValue(), value, `${at}: ${name}`);
}

/** A figure as the page prints it, grouped by `money()`; no figure on this page is negative. */
export const shown = (value: string) => money(value);

const figuresOf = ({ inputs, expected }: Ma42Case) =>
  workingCapitalFinancingClaimFigures(expected, inputs, shown);

/** The page's two sentences, strategy then peak borrowing, figures as the page groups them. */
export const claimSentences = (language: Language, contrast: Ma42Case): string[] => [
  ...workingCapitalFinancingClaimText(language, contrast.expected.claims, figuresOf(contrast)),
];

/** The answer's sentences: the method sentence, then the page's two. */
export const answerSentences = (language: Language, contrast: Ma42Case): string[] => [
  workingCapitalFinancingMethodText(language, figuresOf(contrast)),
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

/** Both tables' rows with the task book's row names, in the page's language. */
export function tableRows(language: Language, { inputs, expected }: Ma42Case) {
  const t = wcfTexts[language];
  const { longTermSources, trough, peak } = expected;
  const typed = (name: Ma42Field) => shown(workingCapitalFinancingFieldText(inputs[name]));
  const points = [
    ["wcf.row.operatingCurrentAssets", trough.operatingCurrentAssets, peak.operatingCurrentAssets],
    ["wcf.row.totalAssets", trough.totalAssets, peak.totalAssets],
    ["wcf.row.lessSources", longTermSources, longTermSources],
    ["wcf.row.temporaryDebt", trough.temporaryDebt, peak.temporaryDebt],
    ["wcf.row.idleFunds", trough.idleFunds, peak.idleFunds],
    ["wcf.row.ratio", trough.ratio, peak.ratio],
  ] as const;
  return {
    sources: [
      ...workingCapitalFinancingSourceFields.map((name) => [t[`wcf.${name}`], typed(name)]),
      [t["wcf.row.totalSources"], shown(longTermSources)],
    ],
    points: [
      [t["wcf.longTermAssets"], typed("longTermAssets"), typed("longTermAssets")],
      ...points.map(([key, atTrough, atPeak]) => [t[key], shown(atTrough), shown(atPeak)]),
    ],
  };
}

/** Both tables row by row, the two sentences verbatim and the rounding footnote. */
export async function expectResult(page: Page, language: Language, contrast: Ma42Case, at: string) {
  const t = wcfTexts[language];
  const rows = tableRows(language, contrast);
  const [sources, points] = tableKeys.map((key) => resultTable(page, language, key));
  await visible(sources);
  assert.deepEqual(await readRows(sources), rows.sources, `${at}: ${t["wcf.sourcesTable"]}`);
  assert.deepEqual(await readRows(points), rows.points, `${at}: ${t["wcf.pointsTable"]}`);
  const claims = await page.locator("p.wcf-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the sentences`);
  await visible(page.locator("p.wcf-note").getByText(t["wcf.rounding"], { exact: true }));
}

/**
 * D1344, at 390 px: with the sample neither table scrolls sideways inside its frame; with the
 * extreme inputs w and w2 (`extremes`) a table may, but only inside its scroll-hint frame.
 */
export async function expectTableFrames(page: Page, at: string, extremes: boolean) {
  const frames = await page.locator(".wcf-table").evaluateAll((tables) =>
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
    const shown = JSON.stringify(frame);
    if (!extremes) assert.ok(frame.scroll <= frame.client, `${at}: a table scrolls ${shown}`);
    else assert.ok(frame.hint && /auto|scroll/.test(frame.overflowX), `${at}: a frame ${shown}`);
  }
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma42Field) {
  const t = wcfTexts[language];
  const text = t[kind === "fix" ? "wcf.fixField" : "wcf.missingField"];
  return text.replace("{field}", t[`wcf.${name}`]);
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
  await visible(page.locator("p.wcf-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".wcf-table").count(), 0, `${at}: no table`);
}

/** A whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: WorkingCapitalFinancingRuleCode,
  at: string,
) {
  const t = wcfTexts[language];
  await visible(page.locator("ul.wcf-rules li").first());
  const rules = await page.locator("ul.wcf-rules li").allTextContents();
  assert.deepEqual(rules, [t[`wcf.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.wcf-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["wcf.outOfScope"], at);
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

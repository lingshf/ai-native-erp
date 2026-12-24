// FAMA-95 (D1353): MA-44's page as the GUI tests read it — its eight fields, the make / buy table,
// the two claim sentences, the rounding footnote and the whole-set rule's text, each figure written
// by `money()` (D1228) — shared by the teaching-sample E2E (textbook-sample-ma44-gui) and the MA
// walk (textbook-walkthrough-ma44). Shaped as safety-stock-gui.ts.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type GradualSupplyRuleCode,
  gradualSupplyClaimFigures,
  gradualSupplyClaimText,
  gradualSupplyMethodText,
} from "@erp/core/contracts/gradual-supply";
import type {
  GradualSupplyContrast,
  GradualSupplySampleInputs,
  GradualSupplySampleMake,
} from "@erp/core/textbook";
import { gradualSupplyZh as zh } from "../../../web/src/gradual-supply/gradual-supply-labels.ts";
import { gradualSupplyEn as en } from "../../../web/src/gradual-supply/gradual-supply-labels-en.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import { money } from "./textbook-walkthrough.ts";

export const gsTexts = { zh, en } as const;
export type Ma44Field = keyof GradualSupplySampleInputs;
/** The sample and every contrast fix the table and the claims. */
export type Ma44Case = GradualSupplyContrast;

export const field = (page: Page, name: Ma44Field) => page.locator(`#gs-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, gsTexts[language]["gs.explain"]);
/** The sample button, which refills all eight inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: gsTexts[language]["gs.sample"], exact: true });
/** The make / buy table, named by its title. */
export const resultTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: gsTexts[language]["gs.table"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa44(page: Page, inputs: Partial<GradualSupplySampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma44Field).fill(value);
}

/** The eight inputs read back from the page. */
export async function expectMa44Inputs(page: Page, inputs: GradualSupplySampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma44Field).inputValue(), value, `${at}: ${name}`);
}

/** A figure as the page prints it, grouped by `money()`; no figure on this page is negative. */
export const shown = (value: string) => money(value);

const figuresOf = ({ inputs, expected }: Ma44Case) =>
  gradualSupplyClaimFigures(expected, inputs, shown);

/** The page's two sentences, cheaper then tradeOff. */
export const claimSentences = (language: Language, contrast: Ma44Case): string[] => [
  ...gradualSupplyClaimText(language, contrast.expected.claims),
];

/** The answer's sentences: the method sentence, then the page's two. */
export const answerSentences = (language: Language, contrast: Ma44Case): string[] => [
  gradualSupplyMethodText(language, figuresOf(contrast)),
  ...claimSentences(language, contrast),
];

/** The table's rows top to bottom; buying has no delivery days. */
const rowKeys = [
  "carryingCost",
  "lot",
  "deliveryDays",
  "peakStock",
  "averageStock",
  "lotsPerYear",
  "inventoryCost",
  "acquisitionCost",
  "totalCost",
] as const satisfies readonly (keyof GradualSupplySampleMake)[];
const NO_DAYS = "—";

/** The table's rows with the task book's row names, in the page's language. */
export function tableRows(language: Language, { expected }: Ma44Case) {
  const t = gsTexts[language];
  const { make, buy } = expected;
  return rowKeys.map((key) => [
    t[`gs.row.${key}`],
    shown(make[key]),
    key === "deliveryDays" ? NO_DAYS : shown(buy[key]),
  ]);
}

/** The table row by row, the two sentences verbatim and the rounding footnote. */
export async function expectResult(page: Page, language: Language, contrast: Ma44Case, at: string) {
  const t = gsTexts[language];
  const table = resultTable(page, language);
  await visible(table);
  const rows = await table
    .locator("tbody tr")
    .evaluateAll((all) =>
      all.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
  assert.deepEqual(rows, tableRows(language, contrast), `${at}: ${t["gs.table"]}`);
  const claims = await page.locator("p.gs-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the sentences`);
  const notes = await page.locator("p.gs-note").allTextContents();
  assert.ok(notes.includes(t["gs.rounding"]), `${at}: the rounding footnote`);
}

/**
 * D1343 / D1344, at 390 px: with the sample the table does not scroll sideways inside its frame;
 * with the extreme inputs w and w2 (`extremes`) it may, but only inside its scroll-hint frame.
 */
export async function expectTableFrame(page: Page, at: string, extremes: boolean) {
  const frames = await page.locator(".gs-table").evaluateAll((tables) =>
    tables.map((table) => {
      const wrap = table.closest(".grid-wrap") as HTMLElement;
      return {
        scroll: wrap.scrollWidth,
        client: wrap.clientWidth,
        hint: wrap.classList.contains("scroll-hint"),
        overflowX: getComputedStyle(wrap).overflowX,
      };
    }),
  );
  assert.equal(frames.length, 1, `${at}: the table frame`);
  const [frame] = frames;
  const json = JSON.stringify(frame);
  if (!extremes) assert.ok(frame.scroll <= frame.client, `${at}: the table scrolls ${json}`);
  else assert.ok(frame.hint && /auto|scroll/.test(frame.overflowX), `${at}: the frame ${json}`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma44Field) {
  const t = gsTexts[language];
  const text = t[kind === "fix" ? "gs.fixField" : "gs.missingField"];
  return text.replace("{field}", t[`gs.${name}`]);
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
  await visible(page.locator("p.gs-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".gs-table").count(), 0, `${at}: no table`);
}

/** The whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: GradualSupplyRuleCode,
  at: string,
) {
  const t = gsTexts[language];
  await visible(page.locator("ul.gs-rules li").first());
  const rules = await page.locator("ul.gs-rules li").allTextContents();
  assert.deepEqual(rules, [t[`gs.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.gs-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["gs.outOfScope"], at);
}

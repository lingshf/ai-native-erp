// FAMA-97 (D1362): MA-45's page as the GUI tests read it — its seven fields, the common period,
// the project A / B table, the two claim sentences, the rounding footnote and the whole-set rule's
// text — shared by the teaching-sample E2E (textbook-sample-ma45-gui) and the MA walk
// (textbook-walkthrough-ma45). Shaped as gradual-supply-gui.ts; figures as the page's decimalText.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type UnequalLifeProjectsRuleCode,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsCloseText,
  unequalLifeProjectsFactsText,
  unequalLifeProjectsMethodText,
} from "@erp/core/contracts/unequal-life-projects";
import type {
  UnequalLifeProjectsContrast,
  UnequalLifeProjectsSampleInputs,
  UnequalLifeProjectsSampleProject,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { unequalLifeProjectsZh as zh } from "../../../web/src/unequal-life-projects/unequal-life-projects-labels.ts";
import { unequalLifeProjectsEn as en } from "../../../web/src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import { button, visible } from "./business-events-gui.ts";

export const ulpTexts = { zh, en } as const;
export type Ma45Field = keyof UnequalLifeProjectsSampleInputs;
/** The sample and every contrast fix the table and the claims. */
export type Ma45Case = UnequalLifeProjectsContrast;

export const field = (page: Page, name: Ma45Field) => page.locator(`#ulp-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, ulpTexts[language]["ulp.explain"]);
/** The sample button, which refills all seven inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: ulpTexts[language]["ulp.sample"], exact: true });
/** The project A / B table, named by its title. */
export const resultTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: ulpTexts[language]["ulp.table"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa45(page: Page, inputs: Partial<UnequalLifeProjectsSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma45Field).fill(value);
}

/** The seven inputs read back from the page. */
export async function expectMa45Inputs(
  page: Page,
  inputs: UnequalLifeProjectsSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma45Field).inputValue(), value, `${at}: ${name}`);
}

/**
 * A figure as the page prints it (decimalText): grouped, its places kept, a true minus sign
 * (D886 ②). Computed independently of the page; factors keep four places, lives none.
 */
export function shown(value: string): string {
  const negative = value.startsWith("-");
  const [integer = "0", fraction] = (negative ? value.slice(1) : value).split(".");
  const grouped = BigInt(integer).toLocaleString("en-US");
  return `${negative ? "\u2212" : ""}${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}

/** A figure as the demo answer quotes it: grouped, with an ASCII "-" (the recompute's output). */
export const quoted = (value: string) => shown(value).replace("\u2212", "-");

/** The page's two sentences, choice then naive. */
export const claimSentences = (language: Language, { inputs, expected }: Ma45Case): string[] => [
  ...unequalLifeProjectsClaimText(
    language,
    expected.claims,
    unequalLifeProjectsClaimFigures(expected, inputs, shown),
  ),
];

/** The answer's sentences: facts, method, the two claims and the close, as the demo quotes them. */
export function answerSentences(language: Language, { inputs, expected }: Ma45Case): string[] {
  const figures = unequalLifeProjectsClaimFigures(expected, inputs);
  return [
    unequalLifeProjectsFactsText(language, figures),
    unequalLifeProjectsMethodText(language, figures),
    ...unequalLifeProjectsClaimText(language, expected.claims, figures),
    unequalLifeProjectsCloseText(language, figures),
  ];
}

/** The table's rows top to bottom. */
const rowKeys = [
  "annuityFactor",
  "netPresentValue",
  "equivalentAnnuity",
  "timesInvested",
  "commonPeriodValue",
] as const satisfies readonly (keyof UnequalLifeProjectsSampleProject)[];

/** The table's rows with the task book's row names, in the page's language. */
export function tableRows(language: Language, { expected }: Ma45Case) {
  const t = ulpTexts[language];
  const { projectA, projectB } = expected;
  return rowKeys.map((key) => [t[`ulp.row.${key}`], shown(projectA[key]), shown(projectB[key])]);
}

/** "共同年限：6 年" / "Common period: 6 years", as the line above the table says it. */
export const commonLine = (language: Language, { expected }: Ma45Case) =>
  ulpTexts[language]["ulp.commonLife"].replace("{years}", shown(expected.commonLife));

/** The common period, the table row by row, the two sentences verbatim and the footnote. */
export async function expectResult(page: Page, language: Language, contrast: Ma45Case, at: string) {
  const t = ulpTexts[language];
  const table = resultTable(page, language);
  await visible(table);
  const common = await page.locator("p.ulp-common").allTextContents();
  assert.deepEqual(common, [commonLine(language, contrast)], `${at}: the common period`);
  const rows = await table
    .locator("tbody tr")
    .evaluateAll((all) =>
      all.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
  assert.deepEqual(rows, tableRows(language, contrast), `${at}: ${t["ulp.table"]}`);
  const claims = await page.locator("p.ulp-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the sentences`);
  const notes = await page.locator("p.ulp-note").allTextContents();
  assert.ok(notes.includes(t["ulp.rounding"]), `${at}: the rounding footnote`);
}

/**
 * D1343 / D1344, at 390 px: with the sample the table does not scroll sideways inside its frame;
 * with the extreme inputs w and w″ (`extremes`) it may, but only inside its scroll-hint frame.
 */
export async function expectTableFrame(page: Page, at: string, extremes: boolean) {
  const frames = await page.locator(".ulp-table").evaluateAll((tables) =>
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
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma45Field) {
  const t = ulpTexts[language];
  const text = t[kind === "fix" ? "ulp.fixField" : "ulp.missingField"];
  return text.replace("{field}", t[`ulp.${name}`]);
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
  await visible(page.locator("p.ulp-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".ulp-table").count(), 0, `${at}: no table`);
  assert.equal(await page.locator("p.ulp-common").count(), 0, `${at}: no common period`);
}

/** The whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: UnequalLifeProjectsRuleCode,
  at: string,
) {
  const t = ulpTexts[language];
  await visible(page.locator("ul.ulp-rules li").first());
  const rules = await page.locator("ul.ulp-rules li").allTextContents();
  assert.deepEqual(rules, [t[`ulp.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.ulp-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["ulp.outOfScope"], at);
}

// FAMA-99 (D1365): MA-46's page as the GUI tests read it — its thirteen fields, the after-tax EBIT,
// the three plan tables, the two claim sentences, the rounding footnote and the whole-set rules'
// text — shared by the teaching-sample E2E (textbook-sample-ma46-gui) and the MA walk. Shaped as
// unequal-life-projects-gui.ts; figures as the page's decimalText.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type CapitalStructurePlan,
  type CapitalStructureRuleCode,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureCloseText,
  capitalStructureFactsText,
  capitalStructureFieldText,
  capitalStructureMethodText,
  capitalStructurePlans,
  capitalStructureTiedPlans,
} from "@erp/core/contracts/capital-structure";
import type { CapitalStructureContrast, CapitalStructureSampleInputs } from "@erp/core/textbook";
import { capitalStructureZh as zh } from "../../../web/src/capital-structure/capital-structure-labels.ts";
import { capitalStructureEn as en } from "../../../web/src/capital-structure/capital-structure-labels-en.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";

export const csdTexts = { zh, en } as const;
export type Ma46Field = keyof CapitalStructureSampleInputs;
/** The sample and every contrast fix the tables and the claims. */
export type Ma46Case = CapitalStructureContrast;

export const field = (page: Page, name: Ma46Field) => page.locator(`#csd-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, csdTexts[language]["csd.explain"]);
/** The sample button, which refills all thirteen inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: csdTexts[language]["csd.sample"], exact: true });
/** A plan's table, named by its title. */
export const planTable = (page: Page, language: Language, plan: CapitalStructurePlan) =>
  page.getByRole("table", { name: csdTexts[language][`csd.${plan}`], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa46(page: Page, inputs: Partial<CapitalStructureSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma46Field).fill(value);
}

/** The thirteen inputs read back from the page. */
export async function expectMa46Inputs(
  page: Page,
  inputs: CapitalStructureSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma46Field).inputValue(), value, `${at}: ${name}`);
}

/**
 * A figure as the page prints it (decimalText) and the demo answer quotes it: grouped, its places
 * kept. Computed independently of the page; every MA-46 figure is non-negative.
 */
export function shown(value: string): string {
  const [integer = "0", fraction] = value.split(".");
  const grouped = BigInt(integer).toLocaleString("en-US");
  return `${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}

/** The plans a tie names, recomputed from the input as the page does; none otherwise. */
const tiedPlans = ({ inputs, expected }: Ma46Case) =>
  expected.claims.best === "tie" ? capitalStructureTiedPlans(inputs) : [];

/** The page's two sentences, best then leverage. */
export const claimSentences = (language: Language, contrast: Ma46Case): string[] => [
  ...capitalStructureClaimText(
    language,
    contrast.expected.claims,
    capitalStructureClaimFigures(contrast.expected, contrast.inputs, shown),
    tiedPlans(contrast),
  ),
];

/** The answer's sentences: facts, method, the two claims and the close, as the demo quotes them. */
export function answerSentences(language: Language, contrast: Ma46Case): string[] {
  const figures = capitalStructureClaimFigures(contrast.expected, contrast.inputs);
  return [
    capitalStructureFactsText(language, figures),
    capitalStructureMethodText(language, figures),
    ...capitalStructureClaimText(language, contrast.expected.claims, figures, tiedPlans(contrast)),
    capitalStructureCloseText(language, figures),
  ];
}

const debtField = { plan1: "debt1", plan2: "debt2", plan3: "debt3" } as const;

/** A plan's rows with the task book's row names, in the page's language. */
export function planRows(
  language: Language,
  { inputs, expected }: Ma46Case,
  plan: CapitalStructurePlan,
) {
  const t = csdTexts[language];
  const figures = expected[plan];
  return [
    [t["csd.row.debt"], shown(capitalStructureFieldText(inputs[debtField[plan]]))],
    [t["csd.row.costOfEquity"], `${shown(figures.costOfEquity)}%`],
    [t["csd.row.equityValue"], shown(figures.equityValue)],
    [t["csd.row.enterpriseValue"], shown(figures.enterpriseValue)],
    [t["csd.row.weightedAverageCost"], `${shown(figures.weightedAverageCost)}%`],
  ];
}

/** "税后息税前利润：3,750,000.00" / "After-tax EBIT: 3,750,000.00", above the tables. */
export const ebitLine = (language: Language, { expected }: Ma46Case) =>
  csdTexts[language]["csd.afterTaxEbit"].replace("{amount}", shown(expected.afterTaxEbit));

/** The after-tax EBIT, each table row by row, the two sentences verbatim and the footnote. */
export async function expectResult(page: Page, language: Language, contrast: Ma46Case, at: string) {
  const t = csdTexts[language];
  await visible(planTable(page, language, "plan1"));
  const ebit = await page.locator("p.csd-ebit").allTextContents();
  assert.deepEqual(ebit, [ebitLine(language, contrast)], `${at}: the after-tax EBIT`);
  assert.equal(await page.locator(".csd-table").count(), 3, `${at}: three tables`);
  for (const plan of capitalStructurePlans) {
    const rows = await planTable(page, language, plan)
      .locator("tbody tr")
      .evaluateAll((all) =>
        all.map((row) =>
          [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? ""),
        ),
      );
    assert.deepEqual(rows, planRows(language, contrast, plan), `${at}: ${t[`csd.${plan}`]}`);
  }
  const claims = await page.locator("p.csd-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the sentences`);
  const notes = await page.locator("p.csd-note").allTextContents();
  assert.ok(notes.includes(t["csd.rounding"]), `${at}: the rounding footnote`);
}

/**
 * D1343 / D1344, at 390 px: with the sample no plan table scrolls sideways inside its frame; with
 * the extreme inputs (`extremes`) a table may, but only inside its scroll-hint frame.
 */
export async function expectTableFrames(page: Page, at: string, extremes: boolean) {
  const frames = await page.locator(".csd-table").evaluateAll((tables) =>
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
  assert.equal(frames.length, 3, `${at}: the three table frames`);
  for (const frame of frames) {
    const json = JSON.stringify(frame);
    if (!extremes) assert.ok(frame.scroll <= frame.client, `${at}: a table scrolls ${json}`);
    else assert.ok(frame.hint && /auto|scroll/.test(frame.overflowX), `${at}: a frame ${json}`);
  }
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma46Field) {
  const t = csdTexts[language];
  const text = t[kind === "fix" ? "csd.fixField" : "csd.missingField"];
  return text.replace("{field}", t[`csd.${name}`]);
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
  await visible(page.locator("p.csd-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(".csd-table").count(), 0, `${at}: no table`);
  assert.equal(await page.locator("p.csd-ebit").count(), 0, `${at}: no after-tax EBIT`);
}

/** The whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: CapitalStructureRuleCode,
  at: string,
) {
  const t = csdTexts[language];
  await visible(page.locator("ul.csd-rules li").first());
  const rules = await page.locator("ul.csd-rules li").allTextContents();
  assert.deepEqual(rules, [t[`csd.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator("p.csd-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["csd.outOfScope"], at);
}

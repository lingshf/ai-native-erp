// FAMA-99 (D1365): the capital structure page's result as the tests read it — the after-tax EBIT
// line, the three plan tables, the claim sentences, the notes and the rule text — and the rows a
// contrast should show, figures grouped by language. As FAMA-97's unequal-life-projects-tables.ts;
// re-exported by capital-structure-support.tsx.
import {
  type CapitalStructurePlan,
  capitalStructureFieldText,
  capitalStructurePlans,
} from "@erp/core/contracts/capital-structure";
import { type CapitalStructureContrast, ma46CapitalStructure } from "@erp/core/textbook";
import type { capitalStructureEn } from "../src/capital-structure/capital-structure-labels-en.ts";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";

export type Text = typeof zh | typeof capitalStructureEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** One plan's table as [item, figure] rows. */
export const planTable = (plan: CapitalStructurePlan, t: Text = zh) => tableRows(t[`csd.${plan}`]);
/** The three plan tables, plans 1 to 3. */
export const planTables = (t: Text = zh) => capitalStructurePlans.map((plan) => planTable(plan, t));
/** Every result table's rows, empty without a result. */
export const tables = () => planTables().filter((rows) => rows.length > 0);

/** A figure as the page shows it: digits grouped by language. */
export const groupedText = (value: string, language: Language = "zh") =>
  decimalText(value, language);

const debtField = { plan1: "debt1", plan2: "debt2", plan3: "debt3" } as const;

/** A contrast's table for `plan`: each row's name and the plan's figure, rates with "%". */
export function planRowsOf(
  { inputs, expected }: CapitalStructureContrast,
  plan: CapitalStructurePlan,
  t: Text = zh,
  language: Language = "zh",
) {
  const figures = expected[plan];
  const amount = (value: string) => groupedText(value, language);
  return [
    [t["csd.row.debt"], amount(capitalStructureFieldText(inputs[debtField[plan]]))],
    [t["csd.row.costOfEquity"], `${amount(figures.costOfEquity)}%`],
    [t["csd.row.equityValue"], amount(figures.equityValue)],
    [t["csd.row.enterpriseValue"], amount(figures.enterpriseValue)],
    [t["csd.row.weightedAverageCost"], `${amount(figures.weightedAverageCost)}%`],
  ];
}

/** A contrast's three tables, plans 1 to 3. */
export const rowsOf = (
  contrast: CapitalStructureContrast,
  t: Text = zh,
  language: Language = "zh",
) => capitalStructurePlans.map((plan) => planRowsOf(contrast, plan, t, language));

/** MA-46's tables in Chinese. */
export const sampleRows = rowsOf(ma46CapitalStructure);
/** The after-tax EBIT line above the tables, or undefined without a result. */
export const afterTaxEbit = () => document.querySelector(".csd-ebit")?.textContent ?? undefined;
/** The after-tax EBIT line a contrast should show. */
export const afterTaxEbitOf = (
  { expected }: CapitalStructureContrast,
  t: Text = zh,
  language: Language = "zh",
) => t["csd.afterTaxEbit"].replace("{amount}", groupedText(expected.afterTaxEbit, language));
/** The sentences under the tables, in order: best, then leverage. */
export const claims = () =>
  [...document.querySelectorAll(".csd-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".csd-rules li")].map((li) => li.textContent);
/** The result's notes after the claims: rounding, then the simplifications. */
export const notes = () =>
  [...document.querySelectorAll(".csd-results-body > .csd-note")].map((note) => note.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".csd-results")?.textContent ?? "";

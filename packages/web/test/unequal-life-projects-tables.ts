// FAMA-97 (D1362): the unequal-life projects page's result as the tests read it — the common
// period, the one table, the claim sentences, the notes and the rule text — and the rows a
// contrast should show, figures grouped by language with "−" for a negative one. As FAMA-95's
// gradual-supply-tables.ts; re-exported by unequal-life-projects-support.tsx.
import { ma45UnequalLifeProjects, type UnequalLifeProjectsContrast } from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import type { unequalLifeProjectsEn } from "../src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";

export type Text = typeof zh | typeof unequalLifeProjectsEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The result table as [item, project A, project B] rows. */
export const resultTable = (t: Text = zh) => tableRows(t["ulp.table"]);
/** Every result table's rows, empty without a result. */
export const tables = () => resultTable();

/** A figure as the page shows it: digits grouped by language, "−" for a negative one. */
export const groupedText = (value: string, language: Language = "zh") =>
  decimalText(value, language);

/** The table's rows in the sample table's order. */
export const rowKeys = [
  "annuityFactor",
  "netPresentValue",
  "equivalentAnnuity",
  "timesInvested",
  "commonPeriodValue",
] as const;

/** A contrast's table: each row's name, project A's figure and project B's. */
export const rowsOf = (
  { expected }: UnequalLifeProjectsContrast,
  t: Text = zh,
  language: Language = "zh",
) =>
  rowKeys.map((key) => [
    t[`ulp.row.${key}`],
    groupedText(expected.projectA[key], language),
    groupedText(expected.projectB[key], language),
  ]);

/** MA-45's table in Chinese. */
export const sampleRows = rowsOf(ma45UnequalLifeProjects);
/** The common period line above the table, or undefined without a result. */
export const commonLife = () => document.querySelector(".ulp-common")?.textContent ?? undefined;
/** The sentences under the table, in order: choice, then naive. */
export const claims = () =>
  [...document.querySelectorAll(".ulp-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".ulp-rules li")].map((li) => li.textContent);
/** The result's notes after the claims: rounding, then the simplifications. */
export const notes = () =>
  [...document.querySelectorAll(".ulp-results-body > .ulp-note")].map((note) => note.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ulp-results")?.textContent ?? "";

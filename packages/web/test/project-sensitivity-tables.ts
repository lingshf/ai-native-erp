// FAMA-87 (D1332): the project sensitivity page's result as the tests read it — the NPV,
// break-even and sensitivity tables, the claim sentences and the rule texts — and the rows a
// contrast should show, amounts grouped with an ASCII "-" (D1332). Re-exported by
// project-sensitivity-support.tsx.
import {
  projectSensitivityFieldText,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
import {
  type ProjectSensitivityContrast,
  type ProjectSensitivityScenario,
  ma40ProjectSensitivity,
} from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type { projectSensitivityEn } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import type { Language } from "../src/ui/labels.ts";

export type Text = typeof zh | typeof projectSensitivityEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The NPV table as [item, value] rows. */
export const npv = (t: Text = zh) => tableRows(t["pjs.npv"]);
/** The break-even table as [variable, break-even, change %] rows. */
export const breakEven = (t: Text = zh) => tableRows(t["pjs.breakEven"]);
/** The sensitivity table as [variable, NPV at +10%, coefficient] rows. */
export const sensitivity = (t: Text = zh) => tableRows(t["pjs.sensitivity"]);
/** Every result table's rows, empty without a result. */
export const tables = () => [...npv(), ...breakEven(), ...sensitivity()];

/** An amount as the page shows it: digits grouped, a negative with an ASCII "-" (D1332). */
export const groupedText = (value: string, language: Language = "zh") =>
  value.startsWith("-")
    ? `-${decimalText(value.slice(1), language)}`
    : decimalText(value, language);

const npvKeys = [
  "contributionMargin",
  "depreciation",
  "operatingCashFlow",
  "annuityFactor",
  "presentValue",
  "investment",
  "netPresentValue",
] as const;
/** A contrast's NPV value column as the page shows it: amounts grouped, the factor raw. */
export function npvValuesOf({ inputs, expected }: ProjectSensitivityContrast, language?: Language) {
  const investment = projectSensitivityFieldText("investment", inputs.investment);
  const values = { ...expected, investment };
  return npvKeys.map((key) =>
    key === "annuityFactor" ? values[key] : groupedText(values[key], language),
  );
}
/** The NPV table's seven rows with these values. */
export const npvRowsOf = (t: Text, values: readonly string[]) =>
  npvKeys.map((key, at) => [t[`pjs.row.${key}`], values[at]]);
/** A contrast's coefficient column, in the tables' variable order. */
export const coefficientsOf = ({ expected }: ProjectSensitivityContrast) =>
  projectSensitivityVariables.map((variable) => expected.coefficients[variable]);

/** The sample's break-even rows as the page shows them. */
export const breakEvenRowsOf = (
  { variables }: ProjectSensitivityScenario,
  t: Text = zh,
  language: Language = "zh",
) =>
  projectSensitivityVariables.map((name) => [
    t[`pjs.var.${name}`],
    groupedText(variables[name].breakEven, language),
    variables[name].change,
  ]);
/** The sample's sensitivity rows as the page shows them. */
export const sensitivityRowsOf = (
  { variables }: ProjectSensitivityScenario,
  t: Text = zh,
  language: Language = "zh",
) =>
  projectSensitivityVariables.map((name) => [
    t[`pjs.var.${name}`],
    groupedText(variables[name].npvAtTenPercent, language),
    variables[name].coefficient,
  ]);

/** MA-40's three tables in Chinese. */
export const sampleNpv = npvRowsOf(zh, npvValuesOf(ma40ProjectSensitivity));
export const sampleBreakEven = breakEvenRowsOf(ma40ProjectSensitivity);
export const sampleSensitivity = sensitivityRowsOf(ma40ProjectSensitivity);
/** The value of NPV row `at` (6 is the NPV). */
export const valueAt = (at: number) => npv()[at]?.[1];
/** The NPV as a contrast's page shows it. */
export const npvOf = ({ expected }: ProjectSensitivityContrast) =>
  groupedText(expected.netPresentValue);
/** The sentences under the tables, in order: method, top, runnerUp, adverseTen. */
export const claims = () =>
  [...document.querySelectorAll(".pjs-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".pjs-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".pjs-results")?.textContent ?? "";

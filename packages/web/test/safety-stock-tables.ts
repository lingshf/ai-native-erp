// FAMA-93 (D1348): the safety stock page's result as the tests read it — the options and the
// lowest-cost tables, the claim sentences, the notes and the rule texts — and the rows a contrast
// should show, figures grouped by language (no figure is negative). As FAMA-91's
// working-capital-financing-tables.ts; re-exported by safety-stock-support.tsx.
import { type SafetyStockContrast, ma43SafetyStock } from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type { safetyStockEn } from "../src/safety-stock/safety-stock-labels-en.ts";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import type { Language } from "../src/ui/labels.ts";

export type Text = typeof zh | typeof safetyStockEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The options as [safety stock, stockout, carrying, total] rows. */
export const optionsTable = (t: Text = zh) => tableRows(t["ss.optionsTable"]);
/** The lowest-cost option as [item, value] rows. */
export const lowestTable = (t: Text = zh) => tableRows(t["ss.lowestTable"]);
/** Every result table's rows, empty without a result. */
export const tables = () => [...optionsTable(), ...lowestTable()];

/** A figure as the page shows it: digits grouped by language. */
export const groupedText = (value: string, language: Language = "zh") =>
  decimalText(value, language);

/** The options table's cost columns after the safety stock, in the sample table's order. */
const costColumns = ["stockoutCost", "carryingCost", "totalCost"] as const;

/** A contrast's options: the lowest one's safety stock says so in words. */
export const optionRowsOf = (
  { expected }: SafetyStockContrast,
  t: Text = zh,
  language: Language = "zh",
) =>
  expected.options.map((option, index) => {
    const safetyStock = groupedText(option.safetyStock, language);
    return [
      index === expected.lowestIndex ? t["ss.lowest"].replace("{value}", safetyStock) : safetyStock,
      ...costColumns.map((column) => groupedText(option[column], language)),
    ];
  });

/** The lowest-cost table's rows after the mean, in the sample table's order. */
const lowestKeys = [
  "safetyStock",
  "reorderPoint",
  "expectedShortage",
  "stockoutCost",
  "carryingCost",
  "totalCost",
] as const;

/** A contrast's lowest-cost option: the mean lead-time demand, then the lowest one's figures. */
export const lowestRowsOf = (
  { expected }: SafetyStockContrast,
  t: Text = zh,
  language: Language = "zh",
) => [
  [t["ss.row.meanDemand"], groupedText(expected.meanDemand, language)],
  ...lowestKeys.map((key) => [t[`ss.row.${key}`], groupedText(expected.lowest[key], language)]),
];

/** MA-43's two tables in Chinese. */
export const sampleOptions = optionRowsOf(ma43SafetyStock);
export const sampleLowest = lowestRowsOf(ma43SafetyStock);
/** The lowest-cost option's total as the page shows it (the lowest table's last row). */
export const lowestTotal = () => lowestTable().at(-1)?.[1];
/** The sentences under the tables, in order: safetyStock, then stockout. */
export const claims = () =>
  [...document.querySelectorAll(".ss-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".ss-rules li")].map((li) => li.textContent);
/** The result's notes after the claims: the tie (on a tie only), rounding and simplifications. */
export const notes = () =>
  [...document.querySelectorAll(".ss-results-body > .ss-note")].map((note) => note.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ss-results")?.textContent ?? "";

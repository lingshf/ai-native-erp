// FAMA-95 (D1353): the gradual supply page's result as the tests read it — the make-or-buy table,
// the claim sentences, the notes and the rule text — and the rows a contrast should show, figures
// grouped by language (no figure is negative). As FAMA-93's safety-stock-tables.ts; re-exported
// by gradual-supply-support.tsx.
import { type GradualSupplyContrast, ma44GradualSupply } from "@erp/core/textbook";
import type { gradualSupplyEn } from "../src/gradual-supply/gradual-supply-labels-en.ts";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";

export type Text = typeof zh | typeof gradualSupplyEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The make-or-buy table as [item, make, buy] rows. */
export const resultTable = (t: Text = zh) => tableRows(t["gs.table"]);
/** Every result table's rows, empty without a result. */
export const tables = () => resultTable();

/** A figure as the page shows it: digits grouped by language. */
export const groupedText = (value: string, language: Language = "zh") =>
  decimalText(value, language);

/** The table's rows in the sample table's order; buying has no delivery days. */
export const rowKeys = [
  "carryingCost",
  "lot",
  "deliveryDays",
  "peakStock",
  "averageStock",
  "lotsPerYear",
  "inventoryCost",
  "acquisitionCost",
  "totalCost",
] as const;

/** A contrast's table: each row's name, the making figure and the buying one, or "—". */
export const rowsOf = (
  { expected }: GradualSupplyContrast,
  t: Text = zh,
  language: Language = "zh",
) =>
  rowKeys.map((key) => [
    t[`gs.row.${key}`],
    groupedText(expected.make[key], language),
    key === "deliveryDays" ? t["gs.none"] : groupedText(expected.buy[key], language),
  ]);

/** MA-44's table in Chinese. */
export const sampleRows = rowsOf(ma44GradualSupply);
/** Making's and buying's totals as the page shows them (the table's last row). */
export const totals = () => resultTable().at(-1)?.slice(1);
/** The sentences under the table, in order: cheaper, then tradeOff. */
export const claims = () =>
  [...document.querySelectorAll(".gs-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".gs-rules li")].map((li) => li.textContent);
/** The result's notes after the claims: rounding, then the simplifications. */
export const notes = () =>
  [...document.querySelectorAll(".gs-results-body > .gs-note")].map((note) => note.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".gs-results")?.textContent ?? "";

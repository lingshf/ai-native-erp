// FAMA-91 (D1341): the working capital financing page's result as the tests read it — the
// long-term sources and the trough and peak tables, the claim sentences and the rule texts — and
// the rows a contrast should show, amounts grouped by language (no figure is negative). As
// FAMA-89's managerial-statement-analysis-tables.ts; re-exported by
// working-capital-financing-support.tsx.
import {
  workingCapitalFinancingFieldText,
  workingCapitalFinancingSourceFields,
} from "@erp/core/contracts/working-capital-financing";
import {
  ma42WorkingCapitalFinancing,
  type WorkingCapitalFinancingContrast,
} from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import type { workingCapitalFinancingEn } from "../src/working-capital-financing/working-capital-financing-labels-en.ts";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";

export type Text = typeof zh | typeof workingCapitalFinancingEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The long-term sources as [item, amount] rows. */
export const sourcesTable = (t: Text = zh) => tableRows(t["wcf.sourcesTable"]);
/** The trough and peak as [item, trough, peak] rows. */
export const pointsTable = (t: Text = zh) => tableRows(t["wcf.pointsTable"]);
/** Every result table's rows, empty without a result. */
export const tables = () => [...sourcesTable(), ...pointsTable()];

/** An amount or ratio as the page shows it: digits grouped by language. */
export const groupedText = (value: string, language: Language = "zh") =>
  decimalText(value, language);

/** The trough and peak table's rows after long-term assets, in the sample table's order. */
const pointKeys = [
  "operatingCurrentAssets",
  "totalAssets",
  "lessSources",
  "temporaryDebt",
  "idleFunds",
  "ratio",
] as const;
const points = ["trough", "peak"] as const;

/** A contrast's long-term sources: the three sources as typed, to two places, then the total. */
export const sourceRowsOf = (
  { inputs, expected }: WorkingCapitalFinancingContrast,
  t: Text = zh,
  language: Language = "zh",
) => [
  ...workingCapitalFinancingSourceFields.map((field) => [
    t[`wcf.${field}`],
    groupedText(workingCapitalFinancingFieldText(inputs[field]), language),
  ]),
  [t["wcf.row.totalSources"], groupedText(expected.longTermSources, language)],
];

/** A contrast's trough and peak: long-term assets as typed, then each point's figures. */
export const pointRowsOf = (
  { inputs, expected }: WorkingCapitalFinancingContrast,
  t: Text = zh,
  language: Language = "zh",
) => {
  const longTermAssets = groupedText(
    workingCapitalFinancingFieldText(inputs.longTermAssets),
    language,
  );
  return [
    [t["wcf.longTermAssets"], longTermAssets, longTermAssets],
    ...pointKeys.map((key) => [
      t[`wcf.row.${key}`],
      ...points.map((point) =>
        groupedText(
          key === "lessSources" ? expected.longTermSources : expected[point][key],
          language,
        ),
      ),
    ]),
  ];
};

/** MA-42's two tables in Chinese. */
export const sampleSources = sourceRowsOf(ma42WorkingCapitalFinancing);
export const samplePoints = pointRowsOf(ma42WorkingCapitalFinancing);
/** The trough's long-term funding ratio as the page shows it (the points table's last row). */
export const troughRatio = () => pointsTable().at(-1)?.[1];
/** The sentences under the tables, in order: strategy, then peakBorrowing. */
export const claims = () =>
  [...document.querySelectorAll(".wcf-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".wcf-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".wcf-results")?.textContent ?? "";

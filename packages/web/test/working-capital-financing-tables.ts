// FAMA-91 (D1341): the working capital financing page's result as the tests read it — the
// long-term sources and the trough and peak tables, the claim sentences and the rule texts — and
// the rows a contrast should show, amounts grouped by language (no figure is negative). The rows'
// items and order are written out from the task book's sample tables, so a page that reorders or
// renames a row fails (BL-46 46-2). As FAMA-89's managerial-statement-analysis-tables.ts;
// re-exported by working-capital-financing-support.tsx.
import { workingCapitalFinancingFieldText } from "@erp/core/contracts/working-capital-financing";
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

type Contrast = WorkingCapitalFinancingContrast;
const points = ["trough", "peak"] as const;
type Point = (typeof points)[number];
/** A row's item in both languages, word for word as FAMA-91's sample tables (样例 MA-42). */
type Item = Readonly<Record<Language, string>>;
/** A sources row: its item and its amount. */
interface SourceRow {
  readonly item: Item;
  readonly amount: (contrast: Contrast) => string;
}
/** A trough and peak row: its item and its figure at either point. */
interface PointRow {
  readonly item: Item;
  readonly figure: (contrast: Contrast, point: Point) => string;
}

/** The long-term sources table, rows in the task book's order (not the page's). */
const sourceRows: readonly SourceRow[] = [
  {
    item: { zh: "股东权益", en: "Equity" },
    amount: ({ inputs }) => workingCapitalFinancingFieldText(inputs.equity),
  },
  {
    item: { zh: "长期债务", en: "Long-term debt" },
    amount: ({ inputs }) => workingCapitalFinancingFieldText(inputs.longTermDebt),
  },
  {
    item: { zh: "经营性流动负债", en: "Spontaneous current liabilities" },
    amount: ({ inputs }) => workingCapitalFinancingFieldText(inputs.operatingCurrentLiabilities),
  },
  {
    item: { zh: "长期资金来源合计", en: "Total long-term sources" },
    amount: ({ expected }) => expected.longTermSources,
  },
];

/** The trough and peak table, rows in the task book's order (not the page's). */
const pointRows: readonly PointRow[] = [
  {
    item: { zh: "长期资产", en: "Long-term assets" },
    figure: ({ inputs }) => workingCapitalFinancingFieldText(inputs.longTermAssets),
  },
  {
    item: { zh: "经营性流动资产", en: "Operating current assets" },
    figure: ({ expected }, point) => expected[point].operatingCurrentAssets,
  },
  {
    item: { zh: "资产合计", en: "Total assets" },
    figure: ({ expected }, point) => expected[point].totalAssets,
  },
  {
    item: { zh: "减：长期资金来源", en: "Less: long-term sources" },
    figure: ({ expected }) => expected.longTermSources,
  },
  {
    item: { zh: "临时性负债", en: "Temporary debt" },
    figure: ({ expected }, point) => expected[point].temporaryDebt,
  },
  {
    item: { zh: "闲置资金", en: "Idle funds" },
    figure: ({ expected }, point) => expected[point].idleFunds,
  },
  {
    item: { zh: "易变现率", en: "Long-term funding ratio" },
    figure: ({ expected }, point) => expected[point].ratio,
  },
];

/** A contrast's long-term sources as [item, amount] rows. */
export const sourceRowsOf = (contrast: Contrast, language: Language = "zh") =>
  sourceRows.map(({ item, amount }) => [item[language], groupedText(amount(contrast), language)]);

/** A contrast's trough and peak as [item, trough, peak] rows. */
export const pointRowsOf = (contrast: Contrast, language: Language = "zh") =>
  pointRows.map(({ item, figure }) => [
    item[language],
    ...points.map((point) => groupedText(figure(contrast, point), language)),
  ]);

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

// FAMA-89 (D1337): the managerial statement analysis page's result as the tests read it — the
// managerial statements, the improved DuPont analysis and the chain substitution, the claim
// sentences and the rule texts — and the rows a contrast should show, amounts grouped with an
// ASCII "-" (D1337). Re-exported by managerial-statement-analysis-support.tsx.
import {
  managerialStatementAnalysisField,
  managerialStatementAnalysisFieldText,
} from "@erp/core/contracts/managerial-statement-analysis";
import {
  type ManagerialStatementAnalysisContrast,
  ma41ManagerialStatementAnalysis,
} from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type { managerialStatementAnalysisEn } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import type { Language } from "../src/ui/labels.ts";

export type Text = typeof zh | typeof managerialStatementAnalysisEn;

/** A table's body as rows of cell texts; empty without a result. */
const tableRows = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The managerial statements as [item, prior, current] rows. */
export const summary = (t: Text = zh) => tableRows(t["msa.summary"]);
/** The improved DuPont analysis as [ratio, prior, current] rows. */
export const dupont = (t: Text = zh) => tableRows(t["msa.dupont"]);
/** The chain substitution as [step, ROE, effect] rows. */
export const substitution = (t: Text = zh) => tableRows(t["msa.substitution"]);
/** Every result table's rows, empty without a result. */
export const tables = () => [...summary(), ...dupont(), ...substitution()];

/** An amount as the page shows it: digits grouped, a negative with an ASCII "-" (D1337). */
export const groupedText = (value: string, language: Language = "zh") =>
  value.startsWith("-")
    ? `-${decimalText(value.slice(1), language)}`
    : decimalText(value, language);

const typedItems = {
  netOperatingAssets: "netOperatingAssets",
  netDebt: "netDebt",
  operatingProfit: "operatingProfit",
  interest: "interest",
} as const;
const summaryKeys = [
  "netOperatingAssets",
  "netDebt",
  "equity",
  "operatingProfit",
  "interest",
  "netProfit",
] as const;
const ratioKeys = [
  "operatingMargin",
  "turnover",
  "returnOnNetOperatingAssets",
  "interestRate",
  "spread",
  "leverage",
  "leverageContribution",
  "returnOnEquity",
] as const;
const years = ["prior", "current"] as const;

/** A contrast's managerial statements: four amounts as typed, equity and net profit derived. */
export const summaryRowsOf = (
  { inputs, expected }: ManagerialStatementAnalysisContrast,
  t: Text = zh,
  language: Language = "zh",
) =>
  summaryKeys.map((key) => [
    t[`msa.row.${key}`],
    ...years.map((year) =>
      groupedText(
        key === "equity" || key === "netProfit"
          ? expected[year][key]
          : managerialStatementAnalysisFieldText(
              inputs[managerialStatementAnalysisField(year, typedItems[key])],
            ),
        language,
      ),
    ),
  ]);
/** A contrast's eight DuPont ratios for both years. */
export const dupontRowsOf = (
  { expected }: ManagerialStatementAnalysisContrast,
  t: Text = zh,
  language: Language = "zh",
) =>
  ratioKeys.map((key) => [
    t[`msa.ratio.${key}`],
    ...years.map((year) => groupedText(expected[year][key], language)),
  ]);
/** A contrast's chain substitution: the first effect and the total's ROE are empty. */
export const substitutionRowsOf = (
  { expected }: ManagerialStatementAnalysisContrast,
  t: Text = zh,
  language: Language = "zh",
) => {
  const { prior, current, steps, effects } = expected;
  const shown = (value: string) => groupedText(value, language);
  return [
    [t["msa.swap.prior"], shown(prior.returnOnEquity), ""],
    [t["msa.swap.operating"], shown(steps.afterOperating), shown(effects.operating)],
    [t["msa.swap.interestRate"], shown(steps.afterInterestRate), shown(effects.interestRate)],
    [t["msa.swap.leverage"], shown(current.returnOnEquity), shown(effects.leverage)],
    [t["msa.swap.total"], "", shown(effects.total)],
  ];
};

/** MA-41's three tables in Chinese. */
export const sampleSummary = summaryRowsOf(ma41ManagerialStatementAnalysis);
export const sampleDupont = dupontRowsOf(ma41ManagerialStatementAnalysis);
export const sampleSubstitution = substitutionRowsOf(ma41ManagerialStatementAnalysis);
/** This year's ROE as the page shows it (the DuPont table's last row). */
export const returnOnEquity = () => dupont().at(-1)?.[2];
/** The sentences under the tables, in order: substitution, spread, mainDriver. */
export const claims = () =>
  [...document.querySelectorAll(".msa-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".msa-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".msa-results")?.textContent ?? "";

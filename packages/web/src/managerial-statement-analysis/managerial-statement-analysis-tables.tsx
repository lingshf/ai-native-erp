import {
  type ManagerialStatementAnalysisFigures,
  type ManagerialStatementAnalysisInput,
  type ManagerialStatementAnalysisItem,
  type ManagerialStatementAnalysisYearFigures,
  managerialStatementAnalysisField,
  managerialStatementAnalysisFieldText,
} from "@erp/core/contracts/managerial-statement-analysis";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ManagerialStatementAnalysisText } from "./managerial-statement-analysis-labels.ts";

// FAMA-89 (D1337): MA-41's three result tables — the managerial statements, the improved DuPont
// analysis and the chain substitution — with the row names of the task book's sample tables.

export type Shown = {
  result: ManagerialStatementAnalysisFigures;
  input: ManagerialStatementAnalysisInput;
  language: Language;
  t: ManagerialStatementAnalysisText;
};
type Row = readonly [string, ...string[]];

/**
 * Digits grouped for the language, a negative with an ASCII "-" as MA-40's tables print it
 * (D1334: signs only, never colour).
 */
export function grouped(value: string, language: Language) {
  return value.startsWith("-")
    ? `-${decimalText(value.slice(1), language)}`
    : decimalText(value, language);
}

/**
 * A row name that wraps between words only: Chrome may break after a hyphen, which split
 * "after-tax" in the 8rem item column at 390 px (D1253 ①, Full 51372601023), so each hyphenated
 * word is kept on one line.
 */
function RowName({ label }: { label: string }) {
  return label.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed label.
      <span key={index} style={{ whiteSpace: "nowrap" }}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** A three-column table with a header row; the first cell of each row heads the row. */
export function Table({
  title,
  head,
  rows,
  className,
}: {
  title: string;
  head: readonly string[];
  rows: readonly Row[];
  className?: string;
}) {
  return (
    <>
      <h4>{title}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className={`grid msa-table ${className ?? ""}`.trim()} aria-label={title}>
          <thead>
            <tr>
              {head.map((cell, index) => (
                <th key={cell} scope="col" className={index ? "num" : undefined}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, ...values]) => (
              <tr key={label}>
                <th scope="row">
                  <RowName label={label} />
                </th>
                {values.map((value, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the columns are fixed.
                  <td key={index} className="num">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The managerial statements' six rows: four amounts as typed and the derived equity and profit. */
export function summaryRows({ result, input, language, t }: Shown): Row[] {
  const typed = (item: Exclude<ManagerialStatementAnalysisItem, "revenue">) =>
    [
      t(`msa.row.${item}`),
      ...(["prior", "current"] as const).map((year) =>
        grouped(
          managerialStatementAnalysisFieldText(input[managerialStatementAnalysisField(year, item)]),
          language,
        ),
      ),
    ] as const;
  const derived = (key: "equity" | "netProfit") =>
    [
      t(`msa.row.${key}`),
      grouped(result.prior[key], language),
      grouped(result.current[key], language),
    ] as const;
  return [
    typed("netOperatingAssets"),
    typed("netDebt"),
    derived("equity"),
    typed("operatingProfit"),
    typed("interest"),
    derived("netProfit"),
  ];
}

/** The improved DuPont table's eight ratios, return on equity last. */
const ratios = [
  "operatingMargin",
  "turnover",
  "returnOnNetOperatingAssets",
  "interestRate",
  "spread",
  "leverage",
  "leverageContribution",
  "returnOnEquity",
] as const satisfies readonly (keyof ManagerialStatementAnalysisYearFigures)[];

export function dupontRows({ result, language, t }: Shown): Row[] {
  return ratios.map((ratio) => [
    t(`msa.ratio.${ratio}`),
    grouped(result.prior[ratio], language),
    grouped(result.current[ratio], language),
  ]);
}

/**
 * The chain substitution: prior ROE, then each swap's ROE and effect, then the change in ROE. The
 * first row's effect and the total's ROE are left empty (D1337).
 */
export function substitutionRows({ result, language, t }: Shown): Row[] {
  const { prior, current, steps, effects } = result;
  const shown = (value: string) => grouped(value, language);
  return [
    [t("msa.swap.prior"), shown(prior.returnOnEquity), ""],
    [t("msa.swap.operating"), shown(steps.afterOperating), shown(effects.operating)],
    [t("msa.swap.interestRate"), shown(steps.afterInterestRate), shown(effects.interestRate)],
    [t("msa.swap.leverage"), shown(current.returnOnEquity), shown(effects.leverage)],
    [t("msa.swap.total"), "", shown(effects.total)],
  ];
}

import {
  type WorkingCapitalFinancingFigures,
  type WorkingCapitalFinancingInput,
  type WorkingCapitalFinancingPointFigures,
  workingCapitalFinancingFieldText,
  workingCapitalFinancingSourceFields,
} from "@erp/core/contracts/working-capital-financing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { WorkingCapitalFinancingText } from "./working-capital-financing-labels.ts";

// FAMA-91 (D1341): MA-42's two result tables — the long-term sources and the trough and peak —
// with the row names of the task book's sample tables. No figure is negative.

export type Shown = {
  result: WorkingCapitalFinancingFigures;
  input: WorkingCapitalFinancingInput;
  language: Language;
  t: WorkingCapitalFinancingText;
};
type Row = readonly [string, ...string[]];

/**
 * A row name that wraps between words only: Chrome may break after a hyphen (D1253 ①), so each
 * hyphenated word ("Long-term") is kept on one line by `.wcf-unbroken`.
 */
function RowName({ label }: { label: string }) {
  return label.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed label.
      <span key={index} className="wcf-unbroken">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * A table with a header row; the first cell of each row heads the row. Only the sources table's
 * last row is a total.
 */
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
        <table className={`grid wcf-table ${className ?? ""}`.trim()} aria-label={title}>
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

/** The three sources as typed, to two places, then their total. */
export function sourceRows({ result, input, language, t }: Shown): Row[] {
  return [
    ...workingCapitalFinancingSourceFields.map(
      (field): Row => [
        t(`wcf.${field}`),
        decimalText(workingCapitalFinancingFieldText(input[field]), language),
      ],
    ),
    [t("wcf.row.totalSources"), decimalText(result.longTermSources, language)],
  ];
}

/** The trough and peak table's rows after long-term assets, in the sample table's order. */
const pointRows = [
  ["operatingCurrentAssets", "wcf.row.operatingCurrentAssets"],
  ["totalAssets", "wcf.row.totalAssets"],
  ["lessSources", "wcf.row.lessSources"],
  ["temporaryDebt", "wcf.row.temporaryDebt"],
  ["idleFunds", "wcf.row.idleFunds"],
  ["ratio", "wcf.row.ratio"],
] as const;

/**
 * Long-term assets as typed, then each point's figures; "Less: long-term sources" shows the same
 * total at both points.
 */
export function troughPeakRows({ result, input, language, t }: Shown): Row[] {
  const longTermAssets = decimalText(
    workingCapitalFinancingFieldText(input.longTermAssets),
    language,
  );
  const value = (point: WorkingCapitalFinancingPointFigures, key: (typeof pointRows)[number][0]) =>
    decimalText(key === "lessSources" ? result.longTermSources : point[key], language);
  return [
    [t("wcf.longTermAssets"), longTermAssets, longTermAssets],
    ...pointRows.map(
      ([key, label]): Row => [t(label), value(result.trough, key), value(result.peak, key)],
    ),
  ];
}

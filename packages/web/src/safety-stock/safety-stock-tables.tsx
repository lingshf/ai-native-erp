import type {
  SafetyStockFigures,
  SafetyStockOptionFigures,
} from "@erp/core/contracts/safety-stock";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SafetyStockText } from "./safety-stock-labels.ts";

// FAMA-93 (D1348): MA-43's two result tables — the safety stock options and the lowest-cost
// option — with the row names and column heads of the task book's sample tables. No figure is
// negative.

export type Shown = {
  result: SafetyStockFigures;
  language: Language;
  t: SafetyStockText;
};
type Row = readonly [string, ...string[]];

/**
 * A row name that wraps between words only: Chrome may break after a hyphen (D1253 ①), so each
 * hyphenated word ("lead-time") is kept on one line by `.ss-unbroken`.
 */
function RowName({ label }: { label: string }) {
  return label.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts of a fixed label.
      <span key={index} className="ss-unbroken">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** A table with a header row; the first cell of each row heads the row. */
export function Table({
  title,
  head,
  rows,
  className,
}: {
  title: string;
  head: readonly string[];
  rows: readonly Row[];
  className: string;
}) {
  return (
    <>
      <h4>{title}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className={`grid ss-table ${className}`} aria-label={title}>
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

/** The options table's cost columns after the safety stock, in the sample table's order. */
const costColumns = ["stockoutCost", "carryingCost", "totalCost"] as const;

/** The options table's head: the safety stock, then the three costs. */
export const optionHead = (t: SafetyStockText) =>
  (["safetyStock", ...costColumns] as const).map((column) => t(`ss.col.${column}`));

/** One row per candidate, safety stock rising; the lowest one's safety stock says so in words. */
export function optionRows({ result, language, t }: Shown): Row[] {
  return result.options.map((option, index): Row => {
    const safetyStock = decimalText(option.safetyStock, language);
    return [
      index === result.lowestIndex ? t("ss.lowest", { value: safetyStock }) : safetyStock,
      ...costColumns.map((column) => decimalText(option[column], language)),
    ];
  });
}

/** The lowest-cost table's rows, in the sample table's order; the total is last. */
const lowestRows = [
  "safetyStock",
  "reorderPoint",
  "expectedShortage",
  "stockoutCost",
  "carryingCost",
  "totalCost",
] as const satisfies readonly (keyof SafetyStockOptionFigures)[];

/** The mean lead-time demand, then the lowest-cost option's figures. */
export function lowestOptionRows({ result, language, t }: Shown): Row[] {
  return [
    [t("ss.row.meanDemand"), decimalText(result.meanDemand, language)],
    ...lowestRows.map(
      (key): Row => [t(`ss.row.${key}`), decimalText(result.lowest[key], language)],
    ),
  ];
}

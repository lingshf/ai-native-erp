import type {
  GradualSupplyFigures,
  GradualSupplyMakeFigures,
} from "@erp/core/contracts/gradual-supply";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { GradualSupplyText } from "./gradual-supply-labels.ts";

// FAMA-95 (D1353): MA-44's one result table — item, make, buy — with the row names and column
// heads of the task book's sample table. Buying has no delivery days: its cell shows "—". No
// figure is negative.

export type Shown = {
  result: GradualSupplyFigures;
  language: Language;
  t: GradualSupplyText;
};
type Row = readonly [string, string, string];

/** The rows in the sample table's order; the total cost is last and bold. */
const rows = [
  "carryingCost",
  "lot",
  "deliveryDays",
  "peakStock",
  "averageStock",
  "lotsPerYear",
  "inventoryCost",
  "acquisitionCost",
  "totalCost",
] as const satisfies readonly (keyof GradualSupplyMakeFigures)[];

/** Each row: its name, the making figure and the buying one (none for the delivery days). */
export function tableRows({ result, language, t }: Shown): Row[] {
  const { make, buy } = result;
  return rows.map((key): Row => {
    const bought = key === "deliveryDays" ? t("gs.none") : decimalText(buy[key], language);
    return [t(`gs.row.${key}`), decimalText(make[key], language), bought];
  });
}

/** The table: a header row, then one row per figure; the first cell of each row heads the row. */
export function GradualSupplyTable(shown: Shown) {
  const { t } = shown;
  const title = t("gs.table");
  const head = [t("gs.col.item"), t("gs.col.make"), t("gs.col.buy")];
  return (
    <>
      <h4>{title}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid gs-table" aria-label={title}>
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
            {tableRows(shown).map(([label, ...values]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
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

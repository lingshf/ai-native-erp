import type {
  DepreciationMethod,
  DepreciationRow,
  FixedAssetDepreciationFigures,
} from "@erp/core/contracts/fixed-asset-depreciation";
import { depreciationMethods } from "@erp/core/contracts/fixed-asset-depreciation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DepreciationText } from "./fixed-asset-depreciation-labels.ts";

export type Shown = { language: Language; t: DepreciationText };
type Figures = Shown & { result: FixedAssetDepreciationFigures };

/** Every method's depreciation year by year, with the total D below: the comparison (D1086). */
export function ComparisonTable({ result, language, t }: Figures) {
  const amount = (value: string) => decimalText(value, language);
  const years = result.schedules.straightLine.map(({ year }) => year);
  const yearOf = (method: DepreciationMethod, year: number) =>
    result.schedules[method][year - 1]?.depreciation ?? "0.00";
  return (
    <section className="depreciation-stack" aria-labelledby="depreciation-comparison">
      <h4 id="depreciation-comparison">{t("depreciation.section.comparison")}</h4>
      <div className="card grid-wrap scroll-hint depreciation-frame">
        <table className="grid depreciation-table">
          <caption>{t("depreciation.comparisonTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("depreciation.column.year")}</th>
              {depreciationMethods.map((method) => (
                <th key={method} scope="col" className="num">
                  {t(`depreciation.method.${method}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((year) => (
              <tr key={year}>
                <th scope="row">{year}</th>
                {depreciationMethods.map((method) => (
                  <td key={method} className="num">
                    {amount(yearOf(method, year))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t("depreciation.total")}</th>
              {depreciationMethods.map((method) => (
                <td key={method} className="num">
                  {amount(result.depreciableAmount)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

const columns = ["opening", "depreciation", "accumulated", "closing"] as const;

/** The year's mark in words, never by colour alone: the switch to even sharing or the cap. */
function mark(row: DepreciationRow, { switchYear, cappedYear }: FixedAssetDepreciationFigures) {
  if (row.year === cappedYear) return "depreciation.mark.capped" as const;
  if (row.year === switchYear) return "depreciation.mark.switch" as const;
  return undefined;
}

/** The selected yearly method's schedule with its rule below it. */
export function DetailTable({
  result,
  selected,
  language,
  t,
}: Figures & { selected: DepreciationMethod }) {
  const method = t(`depreciation.method.${selected}`);
  return (
    <section className="depreciation-stack" aria-labelledby="depreciation-detail">
      <h4 id="depreciation-detail">{t("depreciation.section.detail", { method })}</h4>
      <div className="card grid-wrap scroll-hint depreciation-frame">
        <table className="grid depreciation-table depreciation-detail">
          <caption>{t("depreciation.detailTable", { method })}</caption>
          <thead>
            <tr>
              <th scope="col">{t("depreciation.column.year")}</th>
              {columns.map((key) => (
                <th key={key} scope="col" className="num">
                  {t(`depreciation.column.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.schedules[selected].map((row) => {
              const marked = mark(row, result);
              return (
                <tr key={row.year}>
                  <th scope="row">
                    {row.year}
                    {marked && <span className="depreciation-mark">{t(marked)}</span>}
                  </th>
                  {columns.map((key) => (
                    <td key={key} className="num">
                      {decimalText(row[key], language)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="depreciation-note">{t(`depreciation.rule.${selected}`)}</p>
      </div>
    </section>
  );
}

const entryText = {
  yearly: {
    section: "depreciation.section.entry",
    none: "depreciation.noEntry",
    table: "depreciation.entryTable",
  },
  units: {
    section: "depreciation.section.periodEntry",
    none: "depreciation.noPeriodEntry",
    table: "depreciation.periodEntryTable",
  },
} as const;

/**
 * Year 1's entry (FAMA-40: the period's with units of production), previewed only; at 0 a
 * sentence instead of an empty table.
 */
export function EntrySection({ result, language, t }: Figures) {
  const { entry } = result;
  const text = entryText[result.method === "unitsOfProduction" ? "units" : "yearly"];
  return (
    <section className="depreciation-stack" aria-labelledby="depreciation-entry">
      <h4 id="depreciation-entry">{t(text.section)}</h4>
      {entry === null ? (
        <p className="card depreciation-empty">{t(text.none)}</p>
      ) : (
        <div className="card grid-wrap scroll-hint">
          <table className="grid depreciation-table">
            <caption>{t(text.table)}</caption>
            <thead>
              <tr>
                <th scope="col">{t("depreciation.column.account")}</th>
                <th scope="col" className="num">
                  {t("depreciation.column.debit")}
                </th>
                <th scope="col" className="num">
                  {t("depreciation.column.credit")}
                </th>
              </tr>
            </thead>
            <tbody>
              {entry.map((line) => (
                <tr key={line.account}>
                  <th scope="row">{t(`depreciation.account.${line.account}`)}</th>
                  <td className="num">
                    {line.side === "debit" ? decimalText(line.amount, language) : ""}
                  </td>
                  <td className="num">
                    {line.side === "credit" ? decimalText(line.amount, language) : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="depreciation-note">{t("depreciation.previewOnly")}</p>
    </section>
  );
}

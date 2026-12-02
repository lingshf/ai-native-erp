import type { SegmentsDto } from "@erp/core/contracts/management-segments";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { SegmentsText } from "./segments-labels.ts";

type Amounts = SegmentsDto["unassigned"];

/**
 * FAMA-06 (D862): one row per dimension value, then “Unassigned” and the total, which equals the
 * month's income statement. A deactivated value keeps its row and says so in words.
 */
export function SegmentsTable({
  report,
  month,
  language,
  t,
}: {
  report: SegmentsDto;
  month: string;
  language: Language;
  t: SegmentsText;
}) {
  const caption = t("seg.caption", {
    dimension: report.dimension.name,
    month,
    currency: report.currency,
  });
  const cells = (amounts: Amounts) =>
    (["revenue", "expense", "profit"] as const).map((key) => (
      <td key={key} className="num">
        {decimalText(amounts[key], language)}
      </td>
    ));
  return (
    <div className="card grid-wrap">
      <table className="grid segments-table" aria-label={caption}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t("seg.item")}</th>
            <th scope="col" className="num">
              {t("seg.revenue")}
            </th>
            <th scope="col" className="num">
              {t("seg.expense")}
            </th>
            <th scope="col" className="num">
              {t("seg.profit")}
            </th>
          </tr>
        </thead>
        <tbody>
          {report.columns.map((column) => (
            <tr key={column.code}>
              <th scope="row">
                {column.code} · {column.name}
                {!column.active && <span className="segments-inactive"> {t("seg.inactive")}</span>}
              </th>
              {cells(column)}
            </tr>
          ))}
          <tr>
            <th scope="row">{t("seg.unassigned")}</th>
            {cells(report.unassigned)}
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{t("seg.total")}</th>
            {cells(report.total)}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

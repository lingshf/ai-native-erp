import type { LessorLeaseRow } from "@erp/core/contracts/lessor-lease";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { LessorLeaseText } from "./lessor-lease-labels.ts";

type Props = {
  schedule: readonly LessorLeaseRow[];
  /** Σ finance income, which equals the unearned finance income. */
  interestTotal: string;
  /** Σ receipts, n × P. */
  receiptTotal: string;
  language: Language;
  t: LessorLeaseText;
};

const amounts = ["opening", "interest", "receipt", "closing"] as const;

/**
 * FAMA-75 (D1309): the finance-income schedule, up to 60 rows, then the total row with the
 * finance income and the receipts over the term. As FA-14's schedule, at 390 px it scrolls in its
 * own frame with the period column held in view (rule 28).
 */
export function LessorLeaseSchedule({ schedule, interestTotal, receiptTotal, language, t }: Props) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <div className="card grid-wrap scroll-hint ll-schedule">
      <table className="grid ll-schedule-table" aria-label={t("ll.schedule")}>
        <thead>
          <tr>
            <th scope="col">{t("ll.col.period")}</th>
            {amounts.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`ll.col.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule.map((row) => (
            <tr key={row.period}>
              <th scope="row">{row.period}</th>
              {amounts.map((key) => (
                <td key={key} className="num">
                  {amount(row[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="ll-total">
            <th scope="row">{t("ll.total")}</th>
            <td />
            <td className="num">{amount(interestTotal)}</td>
            <td className="num">{amount(receiptTotal)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

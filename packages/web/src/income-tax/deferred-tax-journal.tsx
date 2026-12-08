import type { DeferredTaxJournalLine } from "@erp/core/contracts/deferred-tax";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./deferred-tax-differences.tsx";

const columns = ["debit", "credit"] as const;

/** FAMA-28 (D1025): the income tax journal, previewed only; a zero side is left blank. */
export function JournalPreview({
  journal,
  language,
  t,
}: Shown & { journal: readonly DeferredTaxJournalLine[] }) {
  const amount = (value: string) => (value === "0.00" ? "" : decimalText(value, language));
  return (
    <section className="deferred-tax-stack" aria-labelledby="deferred-tax-journal">
      <h4 id="deferred-tax-journal">{t("deferredTax.journal")}</h4>
      <div className="card grid-wrap scroll-hint deferred-tax-journal">
        <table className="grid deferred-tax-table">
          <caption>{t("deferredTax.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("deferredTax.column.account")}</th>
              {columns.map((column) => (
                <th key={column} scope="col" className="num">
                  {t(`deferredTax.column.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {journal.map((line) => (
              <tr key={line.account}>
                <th
                  scope="row"
                  className={line.credit === "0.00" ? undefined : "deferred-tax-credit"}
                >
                  {t(`deferredTax.account.${line.account}`)}
                </th>
                {columns.map((column) => (
                  <td key={column} className="num">
                    {amount(line[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="deferred-tax-note">{t("deferredTax.previewOnly")}</p>
    </section>
  );
}

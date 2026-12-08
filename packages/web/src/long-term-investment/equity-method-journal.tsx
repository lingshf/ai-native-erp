import type { EquityMethodEntry } from "@erp/core/contracts/equity-method";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./equity-method-result.tsx";

/** FAMA-30 (D1042): the equity method's entries in order, previewed only; one row per entry. */
export function JournalPreview({
  entries,
  language,
  t,
}: Shown & { entries: readonly EquityMethodEntry[] }) {
  return (
    <section className="equity-method-stack" aria-labelledby="equity-method-journal">
      <h4 id="equity-method-journal">{t("equityMethod.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid equity-method-table">
          <caption>{t("equityMethod.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("equityMethod.column.step")}</th>
              <th scope="col">{t("equityMethod.column.debit")}</th>
              <th scope="col">{t("equityMethod.column.credit")}</th>
              <th scope="col" className="num">
                {t("equityMethod.column.amount")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.step}>
                <th scope="row">{t(`equityMethod.step.${entry.step}`)}</th>
                <td>{t(`equityMethod.account.${entry.debit}`)}</td>
                <td>{t(`equityMethod.account.${entry.credit}`)}</td>
                <td className="num">{decimalText(entry.amount, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="equity-method-note">{t("equityMethod.previewOnly")}</p>
    </section>
  );
}

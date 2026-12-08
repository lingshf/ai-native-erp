import type { LeaseLiabilityEntry } from "@erp/core/contracts/lease-liability";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./lease-liability-result.tsx";

/** FAMA-32 (D1047): the preview entries in order, one row per line; previewed only. */
export function JournalPreview({
  entries,
  language,
  t,
}: Shown & { entries: readonly LeaseLiabilityEntry[] }) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <section className="lease-liability-stack" aria-labelledby="lease-liability-journal">
      <h4 id="lease-liability-journal">{t("leaseLiability.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid lease-liability-table">
          <caption>{t("leaseLiability.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("leaseLiability.column.step")}</th>
              <th scope="col">{t("leaseLiability.column.account")}</th>
              <th scope="col" className="num">
                {t("leaseLiability.column.debit")}
              </th>
              <th scope="col" className="num">
                {t("leaseLiability.column.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.flatMap((entry) =>
              entry.lines.map((line) => (
                <tr key={`${entry.step} ${line.side} ${line.account}`}>
                  <th scope="row">{t(`leaseLiability.step.${entry.step}`)}</th>
                  <td>{t(`leaseLiability.account.${line.account}`)}</td>
                  <td className="num">{line.side === "debit" ? amount(line.amount) : ""}</td>
                  <td className="num">{line.side === "credit" ? amount(line.amount) : ""}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <p className="lease-liability-note">{t("leaseLiability.previewOnly")}</p>
    </section>
  );
}

import type { FvociDebtEntry } from "@erp/core/contracts/fvoci-debt";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./fvoci-debt-result.tsx";

/** FAMA-34 (D1059): the up-to-seven preview entries in order, one row per line; previewed only. */
export function FvociDebtJournal({
  entries,
  language,
  t,
}: Shown & { entries: readonly FvociDebtEntry[] }) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <section className="fvoci-debt-stack" aria-labelledby="fvoci-debt-journal">
      <h4 id="fvoci-debt-journal">{t("fvociDebt.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid fvoci-debt-table">
          <caption>{t("fvociDebt.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("fvociDebt.column.step")}</th>
              <th scope="col">{t("fvociDebt.column.account")}</th>
              <th scope="col" className="num">
                {t("fvociDebt.column.debit")}
              </th>
              <th scope="col" className="num">
                {t("fvociDebt.column.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.flatMap((entry) =>
              entry.lines.map((line) => (
                <tr key={`${entry.step} ${line.side} ${line.account}`}>
                  <th scope="row">{t(`fvociDebt.step.${entry.step}`)}</th>
                  <td>{t(`fvociDebt.account.${line.account}`)}</td>
                  <td className="num">{line.side === "debit" ? amount(line.amount) : ""}</td>
                  <td className="num">{line.side === "credit" ? amount(line.amount) : ""}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <p className="fvoci-debt-note">
        {t("fvociDebt.previewOnly")} {t("fvociDebt.otherPeriods")}
      </p>
    </section>
  );
}

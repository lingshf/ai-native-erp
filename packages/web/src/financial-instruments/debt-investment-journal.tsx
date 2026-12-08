import type { DebtInvestmentEntry } from "@erp/core/contracts/debt-investment";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./debt-investment-result.tsx";

/** FAMA-33 (D1055): the preview entries in order, one row per line; previewed only. */
export function JournalPreview({
  entries,
  language,
  t,
}: Shown & { entries: readonly DebtInvestmentEntry[] }) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <section className="debt-investment-stack" aria-labelledby="debt-investment-journal">
      <h4 id="debt-investment-journal">{t("debtInvestment.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid debt-investment-table">
          <caption>{t("debtInvestment.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("debtInvestment.column.step")}</th>
              <th scope="col">{t("debtInvestment.column.account")}</th>
              <th scope="col" className="num">
                {t("debtInvestment.column.debit")}
              </th>
              <th scope="col" className="num">
                {t("debtInvestment.column.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.flatMap((entry) =>
              entry.lines.map((line) => (
                <tr key={`${entry.step} ${line.side} ${line.account}`}>
                  <th scope="row">{t(`debtInvestment.step.${entry.step}`)}</th>
                  <td>{t(`debtInvestment.account.${line.account}`)}</td>
                  <td className="num">{line.side === "debit" ? amount(line.amount) : ""}</td>
                  <td className="num">{line.side === "credit" ? amount(line.amount) : ""}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <p className="debt-investment-note">{t("debtInvestment.previewOnly")}</p>
    </section>
  );
}

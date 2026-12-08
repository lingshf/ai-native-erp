import type { ExpectedCreditLossEntry } from "@erp/core/contracts/expected-credit-loss";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./expected-credit-loss-result.tsx";

/**
 * FAMA-36 (D1070): period 1's and period m's interest and impairment entries in order, one row per
 * line; previewed only. Initial recognition and coupons are FA-15's.
 */
export function ExpectedCreditLossJournal({
  entries,
  lastPeriod,
  language,
  t,
}: Shown & { entries: readonly ExpectedCreditLossEntry[]; lastPeriod: number }) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <section className="expected-credit-loss-stack" aria-labelledby="expected-credit-loss-journal">
      <h4 id="expected-credit-loss-journal">{t("expectedCreditLoss.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid expected-credit-loss-table">
          <caption>{t("expectedCreditLoss.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("expectedCreditLoss.column.step")}</th>
              <th scope="col">{t("expectedCreditLoss.column.account")}</th>
              <th scope="col" className="num">
                {t("expectedCreditLoss.column.debit")}
              </th>
              <th scope="col" className="num">
                {t("expectedCreditLoss.column.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.flatMap((entry) =>
              entry.lines.map((line) => (
                <tr key={`${entry.step} ${line.side} ${line.account}`}>
                  <th scope="row">
                    {t(`expectedCreditLoss.step.${entry.step}`, { period: lastPeriod })}
                  </th>
                  <td>{t(`expectedCreditLoss.account.${line.account}`)}</td>
                  <td className="num">{line.side === "debit" ? amount(line.amount) : ""}</td>
                  <td className="num">{line.side === "credit" ? amount(line.amount) : ""}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
      <p className="expected-credit-loss-note">
        {t("expectedCreditLoss.previewOnly")} {t("expectedCreditLoss.otherPeriods")}
      </p>
    </section>
  );
}

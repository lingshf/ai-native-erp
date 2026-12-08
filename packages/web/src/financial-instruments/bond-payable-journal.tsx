import type { BondPayableEntry } from "@erp/core/contracts/bond-payable";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./bond-payable-result.tsx";

/**
 * FAMA-37 (D1077): issue, period 1's interest and coupon, and the conversion in order, one row per
 * line; previewed only. A step with nothing to post is left out, never shown empty; with no
 * period-1 entries a row in their place says why.
 */
export function JournalPreview({
  entries,
  conversionPeriod,
  language,
  t,
}: Shown & { entries: readonly BondPayableEntry[]; conversionPeriod: number }) {
  const amount = (value: string) => decimalText(value, language);
  const interest = entries.some(({ step }) => step === "firstInterest");
  return (
    <section className="bond-payable-stack" aria-labelledby="bond-payable-journal">
      <h4 id="bond-payable-journal">{t("bondPayable.journal")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid bond-payable-table">
          <caption>{t("bondPayable.journalTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("bondPayable.column.step")}</th>
              <th scope="col">{t("bondPayable.column.account")}</th>
              <th scope="col" className="num">
                {t("bondPayable.column.debit")}
              </th>
              <th scope="col" className="num">
                {t("bondPayable.column.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.flatMap((entry) => [
              ...entry.lines.map((line) => (
                <tr key={`${entry.step} ${line.side} ${line.account}`}>
                  <th scope="row">
                    {t(`bondPayable.step.${entry.step}`, { period: conversionPeriod })}
                  </th>
                  <td>{t(`bondPayable.account.${line.account}`)}</td>
                  <td className="num">{line.side === "debit" ? amount(line.amount) : ""}</td>
                  <td className="num">{line.side === "credit" ? amount(line.amount) : ""}</td>
                </tr>
              )),
              // D1077 ④: where period 1's entries would be, say why there are none.
              ...(entry.step === "issue" && !interest
                ? [
                    <tr key="no-interest">
                      <td colSpan={4}>{t("bondPayable.noInterestEntry")}</td>
                    </tr>,
                  ]
                : []),
            ])}
          </tbody>
        </table>
      </div>
      <p className="bond-payable-note">
        {t("bondPayable.previewOnly")} {interest && t("bondPayable.otherPeriods")}
      </p>
    </section>
  );
}

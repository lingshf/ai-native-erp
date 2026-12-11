import type { VarianceResultDto } from "@erp/core/contracts/variance";
import type { Language } from "../ui/labels.ts";
import { signedDecimal, type VarianceText } from "./variance-labels.ts";

/** FAMA-07 (D863): the four variances with their assessment in words and colour. */
export function VarianceResultTable({
  result,
  language,
  t,
}: {
  result: VarianceResultDto;
  language: Language;
  t: VarianceText;
}) {
  return (
    <div className="card grid-wrap variance-result">
      <table className="grid" aria-label={t("variance.result")}>
        <caption>{t("variance.result")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("variance.kind")}</th>
            <th scope="col" className="num">
              {t("variance.amount")}
            </th>
            <th scope="col">{t("variance.verdict")}</th>
          </tr>
        </thead>
        <tbody>
          {result.variances.map(({ kind, amount, verdict, roundingNote }) => (
            <tr key={kind}>
              <th scope="row">{t(`variance.${kind}`)}</th>
              <td className="num">{signedDecimal(amount, language)}</td>
              <td className={`variance-${verdict}`}>
                {t(`variance.verdict.${verdict}`)}
                {roundingNote && t("variance.roundingNote")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="variance-hint">
        {t("variance.totals", {
          standard: signedDecimal(result.standard.total, language),
          actual: signedDecimal(result.actual.total, language),
          currency: result.currency,
        })}
      </p>
    </div>
  );
}

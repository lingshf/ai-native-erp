import type { CvpResultDto } from "@erp/core/contracts/management-accounting";
import type { Language } from "../ui/labels.ts";
import type { CvpKey, CvpText } from "./cvp-labels.ts";
import { decimalText } from "./page-text.ts";

type Result = Extract<CvpResultDto, { status: "result" }>;
type Row = readonly [CvpKey, string | null];

function rows(result: Result): readonly Row[] {
  return [
    ["cvp.unitContribution", result.unitContribution],
    ["cvp.contributionRatio", result.contributionRatio],
    ["cvp.breakEvenVolume", result.breakEvenVolume],
    ["cvp.breakEvenSales", result.breakEvenSales],
    ["cvp.targetVolume", result.targetVolume],
    ["cvp.targetSales", result.targetSales],
    ["cvp.actualSales", result.actualSales],
    ["cvp.actualContribution", result.actualContribution],
    ["cvp.actualProfit", result.actualProfit],
    ["cvp.marginVolume", result.marginOfSafety.volume],
    ["cvp.marginSales", result.marginOfSafety.sales],
    ["cvp.marginRatio", result.marginOfSafety.ratio],
    ["cvp.operatingLeverage", result.operatingLeverage],
  ];
}

/** FAMA-03 (D857): the indicators and the +10% sensitivity, as tables (no chart capability yet). */
export function CvpResultTables({
  result,
  language,
  t,
}: {
  result: Result;
  language: Language;
  t: CvpText;
}) {
  const shown = (value: string | null) =>
    value === null ? t("cvp.none") : decimalText(value, language);
  return (
    <div className="cvp-results">
      <div className="card grid-wrap">
        <table className="grid" aria-label={t("cvp.result")}>
          <caption>{t("cvp.result")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("cvp.metric")}</th>
              <th scope="col" className="num">
                {t("cvp.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows(result).map(([key, value]) => (
              <tr key={key}>
                <th scope="row">{t(key)}</th>
                <td className="num">{shown(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card grid-wrap">
        <table className="grid" aria-label={t("cvp.sensitivity")}>
          <caption>{t("cvp.sensitivity")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("cvp.factor")}</th>
              <th scope="col" className="num">
                {t("cvp.profit")}
              </th>
              <th scope="col" className="num">
                {t("cvp.coefficient")}
              </th>
            </tr>
          </thead>
          <tbody>
            {result.sensitivity.map((row) => (
              <tr key={row.factor}>
                <th scope="row">{t(`cvp.${row.factor}`)}</th>
                <td className="num">{shown(row.profit)}</td>
                <td className="num">{shown(row.coefficient)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

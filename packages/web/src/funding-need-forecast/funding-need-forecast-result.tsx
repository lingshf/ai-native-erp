import {
  type FundingNeedForecastFigures,
  type FundingNeedForecastRuleCode,
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastFieldText,
  fundingNeedForecastTeaching,
} from "@erp/core/contracts/funding-need-forecast";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { FundingNeedForecastText } from "./funding-need-forecast-labels.ts";

type Shown = { result: FundingNeedForecastFigures; language: Language; t: FundingNeedForecastText };
type Row = Exclude<keyof FundingNeedForecastFigures, "status" | "claims"> | "financialAssets";

/** The seven rows ΔS … E in the task book's order; F is the input. Each shows even when zero. */
const rows = [
  "salesChange",
  "operatingAssetIncrease",
  "operatingLiabilityIncrease",
  "totalFinancingNeed",
  "financialAssets",
  "retainedEarningsIncrease",
  "externalFinancing",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num fnf-emphasis" : "num");

/** The forecast table; every amount stays on one line (rule 28). */
function ForecastTable({
  amounts,
  language,
  t,
}: Omit<Shown, "result"> & { amounts: Record<Row, string> }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid fnf-table" aria-label={t("fnf.forecast")}>
        <thead>
          <tr>
            <th scope="col">{t("fnf.item")}</th>
            <th scope="col" className="num">
              {t("fnf.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="fnf-sign-note">
              {t("fnf.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`fnf.row.${row}`)}</th>
              <td className={amountClass(amounts[row])}>{decimalText(amounts[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-70 (D1278): the forecast table, the claim sentences — the sales change, then the
 * financing — then the fixed teaching paragraph and scope note. The sentences are the shared
 * wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function FundingNeedForecastResult({
  financialAssets,
  ...shown
}: Shown & { financialAssets: string }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const assets = fundingNeedForecastFieldText(financialAssets);
  const sentences = fundingNeedForecastClaimText(
    language,
    result.claims,
    fundingNeedForecastClaimFigures(result, assets, format),
  );
  return (
    <div className="fnf-results-body">
      <h4>{t("fnf.forecast")}</h4>
      <ForecastTable amounts={{ ...result, financialAssets: assets }} language={language} t={t} />
      {sentences.map((sentence) => (
        <p key={sentence} className="fnf-claim">
          {sentence}
        </p>
      ))}
      <p className="fnf-note">
        {fundingNeedForecastTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="fnf-note fnf-scope">{t("fnf.oneYear")}</p>
    </div>
  );
}

/** The whole-set rule is broken: only its explanation, in the emphasis colour and in words. */
export function FundingNeedForecastRules({
  rules,
  t,
}: {
  rules: readonly FundingNeedForecastRuleCode[];
  t: FundingNeedForecastText;
}) {
  return (
    <ul className="fnf-rules">
      {rules.map((code) => (
        <li key={code}>{t(`fnf.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

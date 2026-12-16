import {
  type DividendPolicyFigures,
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyFieldText,
  dividendPolicyTeaching,
} from "@erp/core/contracts/dividend-policy";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DividendPolicyText } from "./dividend-policy-labels.ts";

type Shown = { result: DividendPolicyFigures; language: Language; t: DividendPolicyText };
type Row = Exclude<keyof DividendPolicyFigures, "status" | "claims">;

/** The seven rows E–Δ, in the result's order; each shows even when zero. */
const rows = [
  "equityNeed",
  "residualDividend",
  "residualRetained",
  "externalEquity",
  "fixedDividend",
  "fixedRetained",
  "difference",
] as const satisfies readonly Row[];

/** A negative difference is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num dvp-emphasis" : "num");

/** The two-column comparison table; every amount stays on one line (rule 28). */
function ComparisonTable({ result, language, t }: Shown) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid dvp-table" aria-label={t("dvp.comparison")}>
        <thead>
          <tr>
            <th scope="col">{t("dvp.item")}</th>
            <th scope="col" className="num">
              {t("dvp.amount")}
            </th>
          </tr>
          <tr>
            <th scope="colgroup" colSpan={2} className="dvp-sign-note">
              {t("dvp.signNote")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`dvp.row.${row}`)}</th>
              <td className={amountClass(result[row])}>{decimalText(result[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-68 (D1265): the comparison table, the claim sentences — the residual policy's dividend,
 * then the comparison — then the fixed teaching paragraph and scope note. The sentences are the
 * shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function DividendPolicyResult({ payoutRatio, ...shown }: Shown & { payoutRatio: string }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const payout = `${format(dividendPolicyFieldText(payoutRatio))}%`;
  const figures = dividendPolicyClaimFigures(result, payout, format);
  const sentences = dividendPolicyClaimText(language, result.claims, figures);
  return (
    <div className="dvp-results-body">
      <h4>{t("dvp.comparison")}</h4>
      <ComparisonTable {...shown} />
      {sentences.map((sentence) => (
        <p key={sentence} className="dvp-claim">
          {sentence}
        </p>
      ))}
      <p className="dvp-note">
        {dividendPolicyTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="dvp-note dvp-scope">{t("dvp.oneYear")}</p>
    </div>
  );
}

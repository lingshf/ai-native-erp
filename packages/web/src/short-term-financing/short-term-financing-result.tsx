import {
  type ShortTermFinancingFigures,
  type ShortTermFinancingInput,
  type ShortTermFinancingRuleCode,
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingRows,
} from "@erp/core/contracts/short-term-financing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ShortTermFinancingText } from "./short-term-financing-labels.ts";

type Shown = { result: ShortTermFinancingFigures; language: Language; t: ShortTermFinancingText };

/** The five teaching simplifications, shown under the claims. */
const simplifications = ["year", "oneTier", "interest", "rounding", "left"] as const;

/** The financing-cost table (item, value); every value stays on one line (rule 28). */
function ComparisonTable({ result, language, t }: Shown) {
  return (
    <>
      <h4>{t("stf.comparison")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid stf-table" aria-label={t("stf.comparison")}>
          <thead>
            <tr>
              <th scope="col">{t("stf.item")}</th>
              <th scope="col" className="num">
                {t("stf.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {shortTermFinancingRows.map((row) => (
              <tr key={row}>
                <th scope="row">{t(`stf.row.${row}`)}</th>
                <td className="num">{decimalText(result[row], language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * FAMA-81 (D1319): the financing-cost table, the method sentence and the financing claim, then
 * the five teaching simplifications. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31).
 */
export function ShortTermFinancingResult({
  input,
  ...shown
}: Shown & { input: ShortTermFinancingInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const figures = shortTermFinancingClaimFigures(result, input, format);
  return (
    <div className="stf-results-body">
      <ComparisonTable {...shown} />
      {shortTermFinancingClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="stf-claim">
          {sentence}
        </p>
      ))}
      <div className="stf-note">
        <p>{t("stf.simplified")}</p>
        <ol className="stf-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`stf.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1319: the broken whole-set rule, shown instead of the result. */
export function ShortTermFinancingRules({
  rules,
  t,
}: {
  rules: readonly ShortTermFinancingRuleCode[];
  t: ShortTermFinancingText;
}) {
  return (
    <ul className="stf-rules">
      {rules.map((code) => (
        <li key={code}>{t(`stf.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

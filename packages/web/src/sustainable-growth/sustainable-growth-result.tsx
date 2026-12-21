import {
  type SustainableGrowthFigures,
  type SustainableGrowthInput,
  type SustainableGrowthRuleCode,
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthRows,
} from "@erp/core/contracts/sustainable-growth";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SustainableGrowthText } from "./sustainable-growth-labels.ts";

type Shown = { result: SustainableGrowthFigures; language: Language; t: SustainableGrowthText };

/** The five teaching simplifications, shown under the claims. */
const simplifications = ["assumptions", "closing", "required", "rounding", "small"] as const;

/** The growth-capacity table (item, value); every value stays on one line (rule 28). */
function CapacityTable({ result, language, t }: Shown) {
  return (
    <>
      <h4>{t("sg.capacity")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid sg-table" aria-label={t("sg.capacity")}>
          <thead>
            <tr>
              <th scope="col">{t("sg.item")}</th>
              <th scope="col" className="num">
                {t("sg.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {sustainableGrowthRows.map((row) => (
              <tr key={row}>
                <th scope="row">{t(`sg.row.${row}`)}</th>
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
 * FAMA-80 (D1316): the growth-capacity table, the method sentence and the gap claim, then the
 * five teaching simplifications. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31).
 */
export function SustainableGrowthResult({
  input,
  ...shown
}: Shown & { input: SustainableGrowthInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const figures = sustainableGrowthClaimFigures(
    result,
    sustainableGrowthClaimInputs(input),
    format,
  );
  return (
    <div className="sg-results-body">
      <CapacityTable {...shown} />
      {sustainableGrowthClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="sg-claim">
          {sentence}
        </p>
      ))}
      <div className="sg-note">
        <p>{t("sg.simplified")}</p>
        <ol className="sg-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`sg.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1316: the broken whole-set rule, shown instead of the result. */
export function SustainableGrowthRules({
  rules,
  t,
}: {
  rules: readonly SustainableGrowthRuleCode[];
  t: SustainableGrowthText;
}) {
  return (
    <ul className="sg-rules">
      {rules.map((code) => (
        <li key={code}>{t(`sg.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

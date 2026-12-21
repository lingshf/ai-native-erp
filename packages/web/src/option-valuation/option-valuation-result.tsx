import {
  type OptionValuationFigures,
  type OptionValuationInput,
  type OptionValuationRow,
  type OptionValuationRuleCode,
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationTeaching,
} from "@erp/core/contracts/option-valuation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { OptionValuationKey, OptionValuationText } from "./option-valuation-labels.ts";

type Shown = { result: OptionValuationFigures; language: Language; t: OptionValuationText };

/** The three result tables and their rows, in the task book's order (D1312). */
const tables = [
  ["ov.payoffs", ["upPrice", "downPrice", "upPayoff", "downPayoff"]],
  ["ov.replication", ["hedgeRatio", "borrowing", "callValue"]],
  ["ov.riskNeutral", ["upProbability", "putValue", "intrinsicValue", "timeValue"]],
] as const satisfies readonly (readonly [OptionValuationKey, readonly OptionValuationRow[]])[];

/** The six teaching simplifications, shown under the claims. */
const simplifications = [
  "period",
  "frictions",
  "rate",
  "european",
  "rounding",
  "probability",
] as const;

type TableProps = Shown & { title: OptionValuationKey; rows: readonly OptionValuationRow[] };

/** One two-column table (item, value); every value stays on one line (rule 28). */
function ValueTable({ title, rows, result, language, t }: TableProps) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid ov-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("ov.item")}</th>
              <th scope="col" className="num">
                {t("ov.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row}>
                <th scope="row">{t(`ov.row.${row}`)}</th>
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
 * FAMA-78 (D1312): the three result tables, the claim sentences — moneyness, then time value —
 * and the detail sentence, then the fixed teaching paragraph and the six simplifications. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function OptionValuationResult({
  input,
  ...shown
}: Shown & { input: OptionValuationInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const figures = optionValuationClaimFigures(result, optionValuationClaimInputs(input), format);
  return (
    <div className="ov-results-body">
      {tables.map(([title, rows]) => (
        <ValueTable key={title} title={title} rows={rows} {...shown} />
      ))}
      {optionValuationClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="ov-claim">
          {sentence}
        </p>
      ))}
      <p className="ov-note">
        {optionValuationTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <div className="ov-note">
        <p>{t("ov.simplified")}</p>
        <ol className="ov-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`ov.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1312: the broken whole-set rule, shown instead of the result. */
export function OptionValuationRules({
  rules,
  t,
}: {
  rules: readonly OptionValuationRuleCode[];
  t: OptionValuationText;
}) {
  return (
    <ul className="ov-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ov.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

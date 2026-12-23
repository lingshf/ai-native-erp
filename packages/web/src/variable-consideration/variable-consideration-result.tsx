import {
  type VariableConsiderationFigures,
  type VariableConsiderationInput,
  type VariableConsiderationRuleCode,
  variableConsiderationClaimFigures,
  variableConsiderationClaimText,
  variableConsiderationFieldText,
  variableConsiderationMethodName,
  variableConsiderationOutcomes,
} from "@erp/core/contracts/variable-consideration";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  VariableConsiderationKey,
  VariableConsiderationText,
} from "./variable-consideration-labels.ts";

type Shown = {
  result: VariableConsiderationFigures;
  input: VariableConsiderationInput;
  language: Language;
  t: VariableConsiderationText;
};

/** The six fixed scope notes (口径), in the spec's order, shown under the footnote. */
const scopeNotes = [
  "vc.scope.outcomes",
  "vc.scope.probabilities",
  "vc.scope.constraint",
  "vc.scope.nonNegative",
  "vc.scope.priceOnly",
  "vc.scope.rounding",
] as const satisfies readonly VariableConsiderationKey[];

const outcomeRows = [
  ["vc.outcome1", "outcome1", variableConsiderationOutcomes[0]],
  ["vc.outcome2", "outcome2", variableConsiderationOutcomes[1]],
  ["vc.outcome3", "outcome3", variableConsiderationOutcomes[2]],
] as const;

/** The results table: each outcome's amount, probability and weighted amount, then E. */
function OutcomesTable({ result, input, language, t }: Shown) {
  const text = (value: string) => decimalText(value, language);
  return (
    <>
      <h4>{t("vc.outcomes")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid vc-table vc-outcomes" aria-label={t("vc.outcomes")}>
          <thead>
            <tr>
              <th scope="col">{t("vc.outcome")}</th>
              <th scope="col" className="num">
                {t("vc.amount")}
              </th>
              <th scope="col" className="num">
                {t("vc.col.probability")}
              </th>
              <th scope="col" className="num">
                {t("vc.weighted")}
              </th>
            </tr>
          </thead>
          <tbody>
            {outcomeRows.map(([label, weighted, { amount, probability }]) => (
              <tr key={label}>
                <th scope="row">{t(label)}</th>
                <td className="num">{text(variableConsiderationFieldText(input[amount]))}</td>
                <td className="num">{text(variableConsiderationFieldText(input[probability]))}</td>
                <td className="num">{text(result.weighted[weighted])}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">{t("vc.row.total")}</th>
              <td />
              <td />
              <td className="num">{text(result.expectedValue)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The summary table: the two estimates, the chosen one, the limit and the transaction price. */
function PriceTable({ result, input, language, t }: Shown) {
  const method = variableConsiderationMethodName(language, result.method);
  const rows = [
    ["vc.row.expectedValue", result.expectedValue],
    ["vc.row.mostLikely", result.mostLikely],
    ["vc.row.estimate", result.estimate],
    ["vc.row.constraintAmount", variableConsiderationFieldText(input.constraintAmount)],
    ["vc.row.constrained", result.constrained],
    ["vc.row.included", result.included],
    ["vc.row.fixedConsideration", variableConsiderationFieldText(input.fixedConsideration)],
    ["vc.row.transactionPrice", result.transactionPrice],
  ] as const satisfies readonly (readonly [VariableConsiderationKey, string])[];
  return (
    <>
      <h4>{t("vc.price")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid vc-table" aria-label={t("vc.price")}>
          <thead>
            <tr>
              <th scope="col">{t("vc.item")}</th>
              <th scope="col" className="num">
                {t("vc.amount")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{t(label, { method })}</th>
                <td className="num">{decimalText(value, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * FAMA-90 (D1340): the outcomes and transaction price tables, the two claims, the rounding
 * footnote and the six fixed scope notes. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31).
 */
export function VariableConsiderationResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = variableConsiderationClaimFigures(
    { ...result, constraintAmount: variableConsiderationFieldText(input.constraintAmount) },
    (value) => decimalText(value, language),
  );
  return (
    <div className="vc-results-body">
      <OutcomesTable {...shown} />
      <PriceTable {...shown} />
      {variableConsiderationClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="vc-claim">
          {sentence}
        </p>
      ))}
      <p className="vc-note">{t("vc.rounding")}</p>
      <div className="vc-note">
        <p>{t("vc.scope")}</p>
        <ol className="vc-scope">
          {scopeNotes.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1340 ④: the broken whole-set rule, shown instead of the result. */
export function VariableConsiderationRules({
  rules,
  t,
}: {
  rules: readonly VariableConsiderationRuleCode[];
  t: VariableConsiderationText;
}) {
  return (
    <ul className="vc-rules">
      {rules.map((code) => (
        <li key={code}>{t(`vc.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

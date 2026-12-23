import {
  type WorkingCapitalFinancingRuleCode,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
} from "@erp/core/contracts/working-capital-financing";
import { decimalText } from "../management/page-text.ts";
import type { WorkingCapitalFinancingText } from "./working-capital-financing-labels.ts";
import {
  type Shown,
  sourceRows,
  Table,
  troughPeakRows,
} from "./working-capital-financing-tables.tsx";

/** The six teaching simplifications, shown under the rounding footnote. */
const simplifications = [
  "points",
  "spontaneous",
  "temporaryDebt",
  "trough",
  "noAdvice",
  "exact",
] as const;

/**
 * FAMA-91 (D1341): the long-term sources and the trough and peak tables, then the strategy and
 * peak borrowing claims, the rounding footnote and the six teaching simplifications. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function WorkingCapitalFinancingResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = workingCapitalFinancingClaimFigures(result, input, (value) =>
    decimalText(value, language),
  );
  return (
    <div className="wcf-results-body">
      <Table
        title={t("wcf.sourcesTable")}
        head={[t("wcf.item"), t("wcf.amount")]}
        rows={sourceRows(shown)}
        className="wcf-sources-table"
      />
      <Table
        title={t("wcf.pointsTable")}
        head={[t("wcf.item"), t("wcf.trough"), t("wcf.peak")]}
        rows={troughPeakRows(shown)}
      />
      {workingCapitalFinancingClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="wcf-claim">
          {sentence}
        </p>
      ))}
      <p className="wcf-note">{t("wcf.rounding")}</p>
      <div className="wcf-note">
        <p>{t("wcf.simplified")}</p>
        <ol className="wcf-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`wcf.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1341: the broken whole-set rule, shown instead of the two tables. */
export function WorkingCapitalFinancingRules({
  rules,
  t,
}: {
  rules: readonly WorkingCapitalFinancingRuleCode[];
  t: WorkingCapitalFinancingText;
}) {
  return (
    <ul className="wcf-rules">
      {rules.map((code) => (
        <li key={code}>{t(`wcf.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

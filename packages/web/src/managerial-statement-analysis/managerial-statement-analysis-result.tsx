import {
  type ManagerialStatementAnalysisRuleCode,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
} from "@erp/core/contracts/managerial-statement-analysis";
import type { ManagerialStatementAnalysisText } from "./managerial-statement-analysis-labels.ts";
import {
  dupontRows,
  grouped,
  type Shown,
  substitutionRows,
  summaryRows,
  Table,
} from "./managerial-statement-analysis-tables.tsx";

/** The seven teaching simplifications, shown under the rounding footnote. */
const simplifications = [
  "prepared",
  "yearEnd",
  "identities",
  "returnOnEquity",
  "order",
  "rounding",
  "exact",
] as const;

/**
 * FAMA-89 (D1337): the managerial statements, the improved DuPont analysis and the chain
 * substitution, then the substitution sentence and the two claims, the rounding footnote and the
 * seven teaching simplifications. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31); the method sentence is left to the answer, the tables
 * already show its figures.
 */
export function ManagerialStatementAnalysisResult(shown: Shown) {
  const { result, input, language, t } = shown;
  const figures = managerialStatementAnalysisClaimFigures(result, input, (value) =>
    grouped(value, language),
  );
  const years = [t("msa.item"), t("msa.prior"), t("msa.current")];
  return (
    <div className="msa-results-body">
      <Table title={t("msa.summary")} head={years} rows={summaryRows(shown)} />
      <Table title={t("msa.dupont")} head={years} rows={dupontRows(shown)} className="msa-dupont" />
      <Table
        title={t("msa.substitution")}
        head={[t("msa.step"), t("msa.roe"), t("msa.effect")]}
        rows={substitutionRows(shown)}
      />
      {managerialStatementAnalysisClaimText(language, result.claims, figures).map((sentence) => (
        <p key={sentence} className="msa-claim">
          {sentence}
        </p>
      ))}
      <p className="msa-note">{t("msa.rounding")}</p>
      <div className="msa-note">
        <p>{t("msa.simplified")}</p>
        <ol className="msa-simplified">
          {simplifications.map((note) => (
            <li key={note}>{t(`msa.simplified.${note}`)}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** D1337: the broken whole-set rule, shown instead of the three tables. */
export function ManagerialStatementAnalysisRules({
  rules,
  t,
}: {
  rules: readonly ManagerialStatementAnalysisRuleCode[];
  t: ManagerialStatementAnalysisText;
}) {
  return (
    <ul className="msa-rules">
      {rules.map((code) => (
        <li key={code}>{t(`msa.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

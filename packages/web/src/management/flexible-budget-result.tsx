import {
  type FlexibleBudgetClaims,
  type FlexibleBudgetFigures,
  type FlexibleBudgetInputs,
  type FlexibleBudgetVariance,
  flexibleBudgetClaims,
} from "@erp/core/contracts/flexible-budget";
import type { Language } from "../ui/labels.ts";
import type { FlexibleBudgetText } from "./flexible-budget-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { language: Language; t: FlexibleBudgetText };

/** A variance with its assessment in words; the colour only repeats the words. */
function VarianceCell({ variance, language, t }: { variance: FlexibleBudgetVariance } & Shown) {
  return (
    <td className={`num flexible-budget-${variance.verdict}`}>
      {decimalText(variance.amount, language)} {t(`flexibleBudget.verdict.${variance.verdict}`)}
      {variance.roundingNote && t("flexibleBudget.roundingNote")}
    </td>
  );
}

function BudgetTable({ rows, language, t }: Pick<FlexibleBudgetFigures, "rows"> & Shown) {
  const columns = ["actual", "flexible", "static", "flexibleVariance", "volumeVariance"] as const;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid">
        <caption>{t("flexibleBudget.budgetTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("flexibleBudget.line")}</th>
            {columns.map((column) => (
              <th scope="col" className="num" key={column}>
                {t(`flexibleBudget.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{t(`flexibleBudget.row.${row.key}`)}</th>
              <td className="num">{decimalText(row.actual, language)}</td>
              <td className="num">{decimalText(row.flexible, language)}</td>
              <td className="num">{decimalText(row.static, language)}</td>
              <VarianceCell variance={row.flexibleVariance} language={language} t={t} />
              <VarianceCell variance={row.volumeVariance} language={language} t={t} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * AUDIT-12 (D1161) MA5-2: why a variance is exactly zero, one line per reason; nothing when the
 * variances need no explanation.
 */
function ZeroVarianceNotes({ claims, t }: { claims: FlexibleBudgetClaims } & Pick<Shown, "t">) {
  const reasons = [claims.fixedVolumeReason, claims.variableEfficiencyReason].filter(
    (reason) => reason !== null,
  );
  if (!reasons.length) return null;
  return (
    <ul className="flexible-budget-notes">
      {reasons.map((reason) => (
        <li key={reason}>{t(`flexibleBudget.note.${reason}`)}</li>
      ))}
    </ul>
  );
}

function OverheadTable({
  overhead,
  claims,
  language,
  t,
}: Pick<FlexibleBudgetFigures, "overhead"> & { claims: FlexibleBudgetClaims } & Shown) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid">
        <caption>{t("flexibleBudget.overheadTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("flexibleBudget.variance")}</th>
            <th scope="col" className="num">
              {t("flexibleBudget.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {overhead.variances.map((variance) => (
            <tr key={variance.kind}>
              <th scope="row">{t(`flexibleBudget.kind.${variance.kind}`)}</th>
              <VarianceCell variance={variance} language={language} t={t} />
            </tr>
          ))}
          <tr>
            <th scope="row">{t("flexibleBudget.total")}</th>
            <VarianceCell variance={overhead.total} language={language} t={t} />
          </tr>
        </tbody>
      </table>
      <p className="flexible-budget-basis">
        {t("flexibleBudget.overheadBasis", {
          standardHours: amount(overhead.standardHours),
          budgetHours: amount(overhead.budgetHours),
          fixedRate: amount(overhead.fixedRate),
          applied: amount(overhead.applied),
          appliedVariable: amount(overhead.appliedVariable),
          appliedFixed: amount(overhead.appliedFixed),
          actual: amount(overhead.actual),
        })}
      </p>
      <ZeroVarianceNotes claims={claims} t={t} />
    </div>
  );
}

/** FAMA-12 (D903): the flexible budget comparison and the overhead variances. */
export function FlexibleBudgetTables({
  inputs,
  result,
  language,
  t,
}: { inputs: FlexibleBudgetInputs; result: FlexibleBudgetFigures } & Shown) {
  return (
    <div className="flexible-budget-results">
      <BudgetTable rows={result.rows} language={language} t={t} />
      <OverheadTable
        overhead={result.overhead}
        claims={flexibleBudgetClaims(inputs)}
        language={language}
        t={t}
      />
    </div>
  );
}

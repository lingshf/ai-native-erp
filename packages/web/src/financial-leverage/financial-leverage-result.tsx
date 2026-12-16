import {
  type FinancialLeverageFigures,
  type FinancialLeveragePlan,
  type FinancialLeverageRuleCode,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
  financialLeveragePrinciple,
} from "@erp/core/contracts/financial-leverage";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { FinancialLeverageKey, FinancialLeverageText } from "./financial-leverage-labels.ts";

type Shown = { result: FinancialLeverageFigures; language: Language; t: FinancialLeverageText };
type PlanRow = keyof FinancialLeveragePlan;
type Cell = { text: string; emphasis: boolean };

/** The five rows of 两种筹资方案, in the plan's order. */
const planRows = [
  "interest",
  "shares",
  "eps",
  "financialLeverage",
  "totalLeverage",
] as const satisfies readonly PlanRow[];

/**
 * A plan's figure as shown: a negative EPS keeps its minus sign and "不适用" is a word, both in the
 * emphasis colour too — never by colour alone.
 */
function planCell(value: string | null, { language, t }: Shown): Cell {
  if (value === null) return { text: t("flv.notApplicable"), emphasis: true };
  return { text: decimalText(value, language), emphasis: value.startsWith("-") };
}
const cellClass = ({ emphasis }: Cell) => (emphasis ? "num flv-emphasis" : "num");

/** A two-column table of labelled figures; every figure stays on one line (rule 28). */
function FigureTable({
  label,
  rows,
  t,
}: {
  label: string;
  rows: readonly (readonly [FinancialLeverageKey, string])[];
  t: FinancialLeverageText;
}) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid flv-table" aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{t("flv.item")}</th>
            <th scope="col" className="num">
              {t("flv.value")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, value]) => (
            <tr key={key}>
              <th scope="row">{t(key)}</th>
              <td className="num">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 两种筹资方案: item, plan A, plan B; a ratio that does not apply says so. */
function PlansTable(shown: Shown) {
  const { result, t } = shown;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid flv-table" aria-label={t("flv.plans")}>
        <thead>
          <tr>
            <th scope="col">{t("flv.item")}</th>
            <th scope="col" className="num">
              {t("flv.plan.equity")}
            </th>
            <th scope="col" className="num">
              {t("flv.plan.debt")}
            </th>
          </tr>
        </thead>
        <tbody>
          {planRows.map((row) => {
            const cells = [result.equityPlan[row], result.debtPlan[row]].map((value) =>
              planCell(value, shown),
            );
            return (
              <tr key={row}>
                <th scope="row">{t(`flv.row.${row}`)}</th>
                {cells.map((cell, at) => (
                  <td key={at === 0 ? "equity" : "debt"} className={cellClass(cell)}>
                    {cell.text}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-65 (D1258): the facts, the two plans with the leverage sentence below them, the
 * indifference point with the choice sentence, then the principle and the fixed note. The sentences
 * are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function FinancialLeverageResult(shown: Shown) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const sentences = financialLeverageClaimText(
    language,
    result.claims,
    financialLeverageClaimFigures(result, format),
  );
  return (
    <div className="flv-results-body">
      <FigureTable
        label={t("flv.facts")}
        rows={[
          ["flv.fact.ebit", format(result.ebit)],
          ["flv.fact.operatingLeverage", format(result.operatingLeverage)],
        ]}
        t={t}
      />
      <h4>{t("flv.plans")}</h4>
      <PlansTable {...shown} />
      <p className="flv-claim flv-leverage">{sentences.leverage}</p>
      <h4>{t("flv.indifference")}</h4>
      <FigureTable
        label={t("flv.indifference")}
        rows={[
          ["flv.indifference.ebit", format(result.indifferenceEbit)],
          ["flv.indifference.eps", format(result.indifferenceEps)],
        ]}
        t={t}
      />
      <p className="flv-claim flv-choice">{sentences.choice}</p>
      <p className="flv-note">
        {financialLeveragePrinciple(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="flv-note flv-scope">{t("flv.assume.scope")}</p>
    </div>
  );
}

/** The whole-set rule is broken: only its explanation, in the emphasis colour and in words. */
export function FinancialLeverageRules({
  rules,
  t,
}: {
  rules: readonly FinancialLeverageRuleCode[];
  t: FinancialLeverageText;
}) {
  return (
    <ul className="flv-rules">
      {rules.map((code) => (
        <li key={code}>{t(`flv.rule.${code}`)}</li>
      ))}
    </ul>
  );
}

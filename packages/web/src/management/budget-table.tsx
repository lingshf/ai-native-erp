import type { BudgetActualDto } from "@erp/core/contracts/budgets";
import type { Language } from "../ui/index.ts";
import type { BudgetText } from "./budget-labels.ts";
import { type BudgetDraft, type BudgetLine, budgetNumber, rateText } from "./budget-model.ts";

type Measure = BudgetActualDto["totals"]["profit"];
type Props = {
  lines: readonly BudgetLine[];
  draft: BudgetDraft;
  setCell: (code: string, value: string) => void;
  aiCodes: ReadonlySet<string>;
  totals: BudgetActualDto["totals"];
  scale: number;
  disabled: boolean;
  language: Language;
  t: BudgetText;
};

/**
 * FAMA-08 (D861): one row per account. Only the budget column is editable, so Tab moves from
 * budget cell to budget cell; the measures come from the saved budget. Assessments are words with
 * a colour, never colour alone.
 */
export function BudgetTable({
  lines,
  draft,
  setCell,
  aiCodes,
  totals,
  scale,
  disabled,
  language,
  t,
}: Props) {
  const zero = scale > 0 ? `0.${"0".repeat(scale)}` : "0";
  if (lines.length === 0) return <p>{t("budget.empty")}</p>;
  return (
    <div className="budget-scroll">
      <table className="data-table budget-table">
        <thead>
          <tr>
            <th scope="col">{t("budget.account")}</th>
            <th scope="col">{t("budget.budget")}</th>
            <th scope="col">{t("budget.actual")}</th>
            <th scope="col">{t("budget.variance")}</th>
            <th scope="col">{t("budget.rate")}</th>
            <th scope="col">{t("budget.verdict")}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.code}>
              <th scope="row">
                <span className="budget-code">{line.code}</span> {line.name}
              </th>
              <td>
                {line.budgetable ? (
                  <BudgetCell
                    line={line}
                    value={draft[line.code] ?? ""}
                    setCell={setCell}
                    ai={aiCodes.has(line.code)}
                    disabled={disabled}
                    t={t}
                  />
                ) : (
                  <span title={t("budget.inactive")}>{t("budget.none")}</span>
                )}
              </td>
              <Measures measure={line.measure} zero={zero} language={language} t={t} />
            </tr>
          ))}
        </tbody>
        <tfoot>
          {(["revenue", "expense", "profit"] as const).map((key) => (
            <tr key={key}>
              <th scope="row">{t(`budget.${key}`)}</th>
              <td className="num">{budgetNumber(totals[key].budget, language)}</td>
              <Measures measure={totals[key]} zero={zero} language={language} t={t} />
            </tr>
          ))}
        </tfoot>
      </table>
    </div>
  );
}

function BudgetCell(props: {
  line: BudgetLine;
  value: string;
  setCell: (code: string, value: string) => void;
  ai: boolean;
  disabled: boolean;
  t: BudgetText;
}) {
  const { line, value, setCell, ai, disabled, t } = props;
  return (
    <span className={ai ? "budget-cell budget-cell-ai" : "budget-cell"}>
      <input
        className="num"
        inputMode="decimal"
        autoComplete="off"
        aria-label={`${line.code} ${line.name} ${t("budget.budget")}`}
        value={value}
        disabled={disabled}
        onChange={(event) => setCell(line.code, event.target.value)}
      />
      {ai && <span className="budget-ai-mark">✦ {t("budget.aiCandidate")}</span>}
    </span>
  );
}

function Measures(props: {
  measure: Measure | undefined;
  zero: string;
  language: Language;
  t: BudgetText;
}) {
  const { measure, zero, language, t } = props;
  if (!measure)
    return (
      <>
        <td className="num">{budgetNumber(zero, language)}</td>
        <td className="num">{t("budget.none")}</td>
        <td className="num">{t("budget.none")}</td>
        <td>{t("budget.none")}</td>
      </>
    );
  return (
    <>
      <td className="num">{budgetNumber(measure.actual, language)}</td>
      <td className="num">{budgetNumber(measure.variance, language)}</td>
      <td className="num">{rateText(measure.rate, language, t)}</td>
      <td className={`budget-verdict budget-${measure.verdict}`}>
        {t(`budget.verdict.${measure.verdict}`)}
      </td>
    </>
  );
}

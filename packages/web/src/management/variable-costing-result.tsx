import type {
  AbsorptionCostingStatement,
  VariableCostingFigures,
  VariableCostingStatement,
} from "@erp/core/contracts/variable-costing";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { VariableCostingKey, VariableCostingText } from "./variable-costing-labels.ts";

type Shown = { language: Language; t: VariableCostingText };
type Figures = Shown & { result: VariableCostingFigures };
type Line = readonly [VariableCostingKey, string];
type StatementLine = keyof VariableCostingStatement | keyof AbsorptionCostingStatement;

/** Subtotals a reader sums to; shown bold. */
const subtotals = new Set<StatementLine>(["contributionMargin", "grossProfit", "operatingProfit"]);

/** One income statement, a line per key in the figures' own order. */
function Statement({
  id,
  caption,
  statement,
  language,
  t,
}: Shown & {
  id: string;
  caption: VariableCostingKey;
  statement: VariableCostingStatement | AbsorptionCostingStatement;
}) {
  return (
    <div className="card grid-wrap scroll-hint variable-costing-frame">
      <table className="grid variable-costing-table" id={id}>
        <caption>{t(caption)}</caption>
        <thead>
          <tr>
            <th scope="col">{t("variableCosting.column.item")}</th>
            <th scope="col" className="num">
              {t("variableCosting.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {(Object.entries(statement) as [StatementLine, string][]).map(([line, value]) => (
            <tr
              key={line}
              className={subtotals.has(line) ? "variable-costing-subtotal" : undefined}
            >
              <th scope="row">{t(`variableCosting.line.${line}`)}</th>
              <td className="num">{decimalText(value, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The headline: both profits, their difference and, by its sign alone, which is higher. */
function Summary({ result, language, t }: Figures) {
  const amount = (value: string) => decimalText(value, language);
  const rows: Line[] = [
    ["variableCosting.measure.variableProfit", result.variableCosting.operatingProfit],
    ["variableCosting.measure.absorptionProfit", result.absorptionCosting.operatingProfit],
    ["variableCosting.measure.difference", result.difference],
  ];
  const gap = amount(result.difference.replace(/^-/u, ""));
  return (
    <div className="card variable-costing-stack">
      <dl className="variable-costing-summary">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{t(term)}</dt>
            <dd className="num">{amount(value)}</dd>
          </div>
        ))}
      </dl>
      <p className="variable-costing-direction">
        {t(`variableCosting.direction.${result.direction}`, { amount: gap })}
      </p>
    </div>
  );
}

/** The difference beside the inventory balances and the two sources it splits into (D1090). */
function Reconciliation({ result, language, t }: Figures) {
  const rows: Line[] = [
    ["variableCosting.check.difference", result.difference],
    ["variableCosting.check.endingFixed", result.endingFixed],
    ["variableCosting.check.beginningFixed", result.beginningFixed],
    ["variableCosting.check.retainedCurrentFixed", result.retainedCurrentFixed],
    ["variableCosting.check.releasedFixed", result.releasedFixed],
  ];
  const { units, fromBeginning, fromCurrent } = result.endingInventory;
  const count = (value: number) => decimalText(String(value), language);
  return (
    <div className="card grid-wrap scroll-hint variable-costing-frame">
      <table className="grid variable-costing-table">
        <caption>{t("variableCosting.reconciliationTable")}</caption>
        <tbody>
          {rows.map(([term, value]) => (
            <tr key={term}>
              <th scope="row">{t(term)}</th>
              <td className="num">{decimalText(value, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="variable-costing-note">{t("variableCosting.check.identity")}</p>
      <p className="variable-costing-note">
        {t("variableCosting.endingUnits", {
          units: count(units),
          fromBeginning: count(fromBeginning),
          fromCurrent: count(fromCurrent),
        })}
      </p>
      <p className="variable-costing-note">
        {t("variableCosting.unitFixed", {
          value: decimalText(result.unitFixedOverheadShown, language),
        })}
      </p>
    </div>
  );
}

/** FAMA-39 (D1090): the headline, both statements and the reconciliation; teaching adds the principles. */
export function VariableCostingResult({
  result,
  teaching,
  ...shown
}: Figures & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <Summary result={result} {...shown} />
      <div className="variable-costing-statements">
        <Statement
          id="variable-costing-variable"
          caption="variableCosting.variableTable"
          statement={result.variableCosting}
          {...shown}
        />
        <Statement
          id="variable-costing-absorption"
          caption="variableCosting.absorptionTable"
          statement={result.absorptionCosting}
          {...shown}
        />
      </div>
      <Reconciliation result={result} {...shown} />
      {teaching && (
        <section
          className="card variable-costing-stack"
          aria-labelledby="variable-costing-principles"
        >
          <h4 id="variable-costing-principles">{t("variableCosting.principlesTitle")}</h4>
          <p>{t("variableCosting.teachingFormulas")}</p>
        </section>
      )}
    </>
  );
}

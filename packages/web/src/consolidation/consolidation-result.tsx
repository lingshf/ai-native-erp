import type { ConsolidationEliminationFigures } from "@erp/core/contracts/consolidation-elimination";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import { JournalPreview } from "./consolidation-journal.tsx";
import type { ConsolidationText } from "./consolidation-labels.ts";

export type Shown = { language: Language; t: ConsolidationText };
type Figures = Shown & { result: ConsolidationEliminationFigures };

/** The cost method's figures beside the equity method's, investment income first. */
function Methods({ cost, result, language, t }: Figures & { cost: string }) {
  const amount = (value: string) => decimalText(value, language);
  const rows = [
    ["income", result.costMethodIncome, result.incomeShare],
    ["investment", cost, result.adjustedInvestment],
  ] as const;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid consolidation-table">
        <caption>{t("consolidation.methodsTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("consolidation.column.item")}</th>
            <th scope="col" className="num">
              {t("consolidation.column.costMethod")}
            </th>
            <th scope="col" className="num">
              {t("consolidation.column.equityMethod")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, costMethod, equityMethod]) => (
            <tr key={key}>
              <th scope="row">{t(`consolidation.method.${key}`)}</th>
              <td className="num">{amount(costMethod)}</td>
              <td className="num">{amount(equityMethod)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="consolidation-note">
        {t("consolidation.methodsNote", {
          income: amount(result.incomeShare),
          dividend: amount(result.dividendShare),
        })}
      </p>
    </div>
  );
}

type SummaryKey =
  | "subsidiaryEndingEquity"
  | "nciEnding"
  | "nciIncome"
  | "unrealizedProfit"
  | "consolidatedNetIncome"
  | "attributableToParent";

/** A titled list of figures, each labelled in words. */
function Summary({
  id,
  rows,
  result,
  language,
  t,
}: Figures & {
  id: "equity" | "income";
  rows: readonly (readonly [label: Parameters<ConsolidationText>[0], key: SummaryKey])[];
}) {
  return (
    <section className="card consolidation-stack" aria-labelledby={`consolidation-${id}`}>
      <h4 id={`consolidation-${id}`}>{t(`consolidation.${id}`)}</h4>
      <dl className="consolidation-summary">
        {rows.map(([label, key]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd className="num">{decimalText(result[key], language)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const equityRows = [
  ["consolidation.subsidiaryEndingEquity", "subsidiaryEndingEquity"],
  ["consolidation.nciEnding", "nciEnding"],
  ["consolidation.nciIncome", "nciIncome"],
  ["consolidation.unrealizedProfit", "unrealizedProfit"],
] as const;
const incomeRows = [
  ["consolidation.consolidatedNetIncome", "consolidatedNetIncome"],
  ["consolidation.attributableToParent", "attributableToParent"],
  ["consolidation.attributableToNci", "nciIncome"],
] as const;
const principles = ["Control", "Equity", "Nci", "Unrealized", "Scope"] as const;

/**
 * FAMA-31 (D1046): in worksheet order after the initial measurement — cost method beside equity
 * method, the subsidiary's equity and the non-controlling interest, the six entries, then the
 * consolidated net income and its split; teaching mode adds the principles.
 */
export function ConsolidationResult({
  cost,
  result,
  teaching,
  ...shown
}: Figures & { cost: string; teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <Methods cost={cost} result={result} {...shown} />
      <Summary id="equity" rows={equityRows} result={result} {...shown} />
      <JournalPreview entries={result.entries} {...shown} />
      <Summary id="income" rows={incomeRows} result={result} {...shown} />
      {teaching && (
        <section className="card consolidation-stack" aria-labelledby="consolidation-principles">
          <h4 id="consolidation-principles">{t("consolidation.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`consolidation.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}

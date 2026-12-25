import {
  type CapitalStructureFigures,
  type CapitalStructureInput,
  type CapitalStructurePlan,
  capitalStructureFieldText,
  capitalStructurePlans,
} from "@erp/core/contracts/capital-structure";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CapitalStructureText } from "./capital-structure-labels.ts";

// FAMA-99 (D1365): MA-46's three result tables — one per plan, item and that plan's figure — side
// by side when they fit, with the after-tax EBIT above them. No column totals.

export type Shown = {
  result: CapitalStructureFigures;
  input: CapitalStructureInput;
  language: Language;
  t: CapitalStructureText;
};
type Row = readonly [string, string];

const debtField = { plan1: "debt1", plan2: "debt2", plan3: "debt3" } as const;

/** One plan's rows in the task book's order; rows 4 and 5 are bold (the css). */
export function planRows(plan: CapitalStructurePlan, { result, input, language, t }: Shown): Row[] {
  const figures = result[plan];
  const amount = (value: string) => decimalText(value, language);
  const percent = (value: string) => `${amount(value)}%`;
  return [
    [t("csd.row.debt"), amount(capitalStructureFieldText(input[debtField[plan]]))],
    [t("csd.row.costOfEquity"), percent(figures.costOfEquity)],
    [t("csd.row.equityValue"), amount(figures.equityValue)],
    [t("csd.row.enterpriseValue"), amount(figures.enterpriseValue)],
    [t("csd.row.weightedAverageCost"), percent(figures.weightedAverageCost)],
  ];
}

/** One plan's title, then its table in its own scroll wrapper: a header row and five rows. */
function PlanTable({ plan, ...shown }: Shown & { plan: CapitalStructurePlan }) {
  const { t } = shown;
  const title = t(`csd.${plan}`);
  return (
    <div className="csd-plan">
      <h4>{title}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid csd-table" aria-label={title}>
          <thead>
            <tr>
              <th scope="col">{t("csd.col.item")}</th>
              <th scope="col" className="num">
                {title}
              </th>
            </tr>
          </thead>
          <tbody>
            {planRows(plan, shown).map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td className="num">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The after-tax EBIT line, then the three plans' tables. */
export function CapitalStructureTables(shown: Shown) {
  const { result, language, t } = shown;
  return (
    <>
      <p className="csd-ebit">
        {t("csd.afterTaxEbit", { amount: decimalText(result.afterTaxEbit, language) })}
      </p>
      <div className="csd-tables">
        {capitalStructurePlans.map((plan) => (
          <PlanTable key={plan} {...shown} plan={plan} />
        ))}
      </div>
    </>
  );
}

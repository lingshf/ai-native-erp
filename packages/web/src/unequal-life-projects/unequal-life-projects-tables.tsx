import type {
  UnequalLifeProjectsFigures,
  UnequalLifeProjectsProjectFigures,
} from "@erp/core/contracts/unequal-life-projects";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { UnequalLifeProjectsText } from "./unequal-life-projects-labels.ts";

// FAMA-97 (D1362): MA-45's one result table — item, project A, project B — with the row names and
// column heads of the task book's sample table. Negative figures show "−" (decimalText), never a
// colour.

export type Shown = {
  result: UnequalLifeProjectsFigures;
  language: Language;
  t: UnequalLifeProjectsText;
};
type Row = readonly [string, string, string];

/** The rows in the sample table's order; the 3rd and 5th rows are bold. */
const rows = [
  "annuityFactor",
  "netPresentValue",
  "equivalentAnnuity",
  "timesInvested",
  "commonPeriodValue",
] as const satisfies readonly (keyof UnequalLifeProjectsProjectFigures)[];

/** Each row: its name, project A's figure and project B's. */
export function tableRows({ result, language, t }: Shown): Row[] {
  const { projectA, projectB } = result;
  return rows.map(
    (key): Row => [
      t(`ulp.row.${key}`),
      decimalText(projectA[key], language),
      decimalText(projectB[key], language),
    ],
  );
}

/** The common period above the table, then the table: a header row and one row per figure. */
export function UnequalLifeProjectsTable(shown: Shown) {
  const { result, language, t } = shown;
  const title = t("ulp.table");
  const head = [t("ulp.col.item"), t("ulp.col.projectA"), t("ulp.col.projectB")];
  return (
    <>
      <h4>{title}</h4>
      <p className="ulp-common">
        {t("ulp.commonLife", { years: decimalText(result.commonLife, language) })}
      </p>
      <div className="card grid-wrap scroll-hint">
        <table className="grid ulp-table" aria-label={title}>
          <thead>
            <tr>
              {head.map((cell, index) => (
                <th key={cell} scope="col" className={index ? "num" : undefined}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows(shown).map(([label, ...values]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the columns are fixed.
                  <td key={index} className="num">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

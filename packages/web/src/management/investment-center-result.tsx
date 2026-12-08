import type { InvestmentCenterFigures } from "@erp/core/contracts/investment-center";
import { Decisions } from "./investment-center-decisions.tsx";
import { formats, type Shown } from "./investment-center-format.ts";

type Project = NonNullable<InvestmentCenterFigures["project"]>;
type After = NonNullable<InvestmentCenterFigures["after"]>;

const rows = [
  "margin",
  "turnover",
  "operatingIncome",
  "averageAssets",
  "roi",
  "requiredReturn",
  "residualIncome",
] as const;
type Row = (typeof rows)[number];
type Column = Partial<Record<Row, string>>;
type Columns = (readonly ["current" | "project" | "after" | "change", Column])[];

/** D1007's four columns, each a cell per row; a row a column has no figure for shows "—". The
 * change column holds only ROI (percentage points) and residual income, as in the task table. */
function columns({ inputs, result, language, t }: Shown): Columns {
  const { money, percent, times, signed } = formats(language, t);
  const { current } = result;
  const now: Column = {
    margin: percent(current.margin),
    turnover: times(current.turnover),
    operatingIncome: money(inputs.operatingIncome),
    averageAssets: money(inputs.averageAssets),
    roi: percent(current.roi),
    requiredReturn: money(current.requiredReturn),
    residualIncome: money(current.residualIncome),
  };
  if (!result.project || !result.after) return [["current", now]];
  const returns = ({ roi, requiredReturn, residualIncome }: Project | After): Column => ({
    roi: percent(roi),
    requiredReturn: money(requiredReturn),
    residualIncome: money(residualIncome),
  });
  const { after, project } = result;
  return [
    ["current", now],
    [
      "project",
      {
        operatingIncome: money(inputs.projectIncome),
        averageAssets: money(inputs.projectInvestment),
        ...returns(project),
      },
    ],
    [
      "after",
      {
        operatingIncome: money(after.operatingIncome),
        averageAssets: money(after.averageAssets),
        ...returns(after),
      },
    ],
    [
      "change",
      { roi: signed(after.roiChange), residualIncome: signed(after.residualIncomeChange) },
    ],
  ];
}

/** The table; at 390 px it scrolls in its own frame with the item column held. */
function FiguresTable(shown: Shown) {
  const { t } = shown;
  const shownColumns = columns(shown);
  return (
    <div className="card grid-wrap scroll-hint investment-figures">
      <table className="grid investment-table">
        <caption>{t("center.table")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("center.column.item")}</th>
            {shownColumns.map(([key]) => (
              <th key={key} scope="col" className="num">
                {t(`center.column.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`center.row.${row}`)}</th>
              {shownColumns.map(([key, cells]) => (
                <td
                  key={key}
                  className="num"
                  aria-label={cells[row] ? undefined : t("center.none")}
                >
                  {cells[row] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** FAMA-26 (D1007): the four-column table, then the decisions; teaching mode adds the principles. */
export function InvestmentCenterResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <FiguresTable {...shown} />
      <Decisions {...shown} />
      {teaching && (
        <section className="card investment-stack" aria-labelledby="investment-principles">
          <h4 id="investment-principles">{t("center.principlesTitle")}</h4>
          <p>{t("center.principlesRoi")}</p>
          <p>{t("center.principlesRi")}</p>
          <p>{t("center.principlesLimit")}</p>
        </section>
      )}
    </>
  );
}

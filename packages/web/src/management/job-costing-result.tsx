import type { JobCostingFigures, JobCostingInputs } from "@erp/core/contracts/job-costing";
import type { Language } from "../ui/labels.ts";
import type { JobCostingText } from "./job-costing-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { language: Language; t: JobCostingText };
type Figures = { inputs: JobCostingInputs; result: JobCostingFigures };

const costColumns = [
  "job",
  "status",
  "units",
  "directMaterials",
  "directLabour",
  "labourHours",
  "appliedOverhead",
  "totalCost",
  "unitCost",
] as const;

/** Each job's cost sheet in one row, then the totals of the four amounts that add up. */
function CostSheets({ inputs, result, language, t }: Shown & Figures) {
  const amount = (value: string) => decimalText(value, language);
  const { totals } = result;
  return (
    <div className="card grid-wrap scroll-hint job-costing-figures">
      <table className="grid job-costing-table">
        <caption>{t("jobCosting.costTable")}</caption>
        <thead>
          <tr>
            {costColumns.map((column) => (
              <th
                key={column}
                scope="col"
                className={column === "job" || column === "status" ? undefined : "num"}
              >
                {t(`jobCosting.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.jobs.map((row, at) => (
            <tr key={row.job}>
              <th scope="row">{row.job}</th>
              <td>{t(`jobCosting.status.${row.status}`)}</td>
              <td className="num">{amount(row.units)}</td>
              <td className="num">{amount(row.directMaterials)}</td>
              <td className="num">{amount(row.directLabour)}</td>
              <td className="num">{amount(inputs.jobs[at]?.labourHours ?? "")}</td>
              <td className="num">{amount(row.appliedOverhead)}</td>
              <td className="num">{amount(row.totalCost)}</td>
              <td className="num">
                {row.unitCost === null ? (
                  <span title={t("jobCosting.inProcessUnit")}>
                    <span aria-hidden="true">{t("jobCosting.notApplicable")}</span>
                    <span className="visually-hidden">{t("jobCosting.inProcessUnit")}</span>
                  </span>
                ) : (
                  amount(row.unitCost)
                )}
              </td>
            </tr>
          ))}
          <tr className="job-costing-total">
            <th scope="row" colSpan={3}>
              {t("jobCosting.totals")}
            </th>
            <td className="num">{amount(totals.directMaterials)}</td>
            <td className="num">{amount(totals.directLabour)}</td>
            <td />
            <td className="num">{amount(totals.appliedOverhead)}</td>
            <td className="num">{amount(totals.totalCost)}</td>
            <td />
          </tr>
        </tbody>
      </table>
      <p className="job-costing-note job-costing-exact">{t("jobCosting.exactNote")}</p>
    </div>
  );
}

const flows = ["workInProcess", "finishedGoods", "costOfGoodsSold"] as const;

/** The three balances the job costs end in, and that they add up to the total job cost. */
function CostFlow({ result, language, t }: Shown & { result: JobCostingFigures }) {
  return (
    <div className="card grid-wrap scroll-hint job-costing-flow">
      <table className="grid job-costing-table">
        <caption>{t("jobCosting.flowTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("jobCosting.column.balance")}</th>
            <th scope="col" className="num">
              {t("jobCosting.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {flows.map((key) => (
            <tr key={key}>
              <th scope="row">{t(`jobCosting.flow.${key}`)}</th>
              <td className="num">{decimalText(result[key], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="job-costing-note">
        {t("jobCosting.flowSum", { total: decimalText(result.totals.totalCost, language) })}
      </p>
    </div>
  );
}

const effectIcon = { under: "▲", over: "▼", zero: "=" } as const;

/** Actual − applied, its direction in words and an icon (never colour alone), and the adjusted COGS. */
function Difference({ result, language, t }: Shown & { result: JobCostingFigures }) {
  const effect = result.differenceEffect;
  const amount = (value: string) => decimalText(value, language);
  return (
    <section className="card job-costing-stack" aria-labelledby="job-costing-difference">
      <h4 id="job-costing-difference">{t("jobCosting.differenceTitle")}</h4>
      <p className={`job-costing-effect job-costing-effect-${effect}`}>
        <span aria-hidden="true">{effectIcon[effect]} </span>
        <strong>{t(`jobCosting.effect.${effect}`)}</strong>
      </p>
      <p>
        {t(`jobCosting.difference.${effect}`, {
          actual: amount(result.actualOverhead),
          applied: amount(result.totals.appliedOverhead),
          amount: amount(result.overheadDifference.replace(/^-/u, "")),
          adjusted: amount(result.adjustedCostOfGoodsSold),
        })}
      </p>
    </section>
  );
}

/** FAMA-29 (D1031): the cost sheets with their totals, where the cost goes, and the difference. */
export function JobCostingResult(props: Shown & Figures) {
  return (
    <>
      <CostSheets {...props} />
      <CostFlow {...props} />
      <Difference {...props} />
    </>
  );
}

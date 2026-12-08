import type { JobCostingText } from "./job-costing-labels.ts";

const aspects = ["object", "industry", "wip"] as const;
const principles = ["Rate", "Sheet", "Difference", "Compare"] as const;

/** D1031's static comparison with MA-8 process costing: three rows, nothing calculated. */
export function ProcessComparison({ t }: { t: JobCostingText }) {
  return (
    <div className="card grid-wrap scroll-hint job-costing-compare">
      <table className="grid job-costing-table">
        <caption>{t("jobCosting.compareTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("jobCosting.compare.aspect")}</th>
            <th scope="col">{t("jobCosting.compare.jobOrder")}</th>
            <th scope="col">{t("jobCosting.compare.process")}</th>
          </tr>
        </thead>
        <tbody>
          {aspects.map((aspect) => (
            <tr key={aspect}>
              <th scope="row">{t(`jobCosting.compare.${aspect}`)}</th>
              <td>{t(`jobCosting.compare.${aspect}.jobOrder`)}</td>
              <td>{t(`jobCosting.compare.${aspect}.process`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Teaching mode's accounting principles: the rate, the cost sheet, the difference, MA-8. */
export function JobCostingPrinciples({ t }: { t: JobCostingText }) {
  return (
    <section className="card job-costing-stack" aria-labelledby="job-costing-principles">
      <h4 id="job-costing-principles">{t("jobCosting.principlesTitle")}</h4>
      {principles.map((key) => (
        <p key={key}>{t(`jobCosting.principles${key}`)}</p>
      ))}
    </section>
  );
}

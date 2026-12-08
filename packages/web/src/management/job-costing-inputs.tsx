import {
  type JobCostingJobInputs,
  type JobCostingRowField,
  type JobCostingWholeField,
  jobStatuses,
} from "@erp/core/contracts/job-costing";
import { useFocusAfterChange } from "../ui/use-focus-after-change.ts";
import { Field, Issue } from "./job-costing-field.tsx";
import type { JobCostingText } from "./job-costing-labels.ts";
import { type JobCostingState, rowSpot } from "./use-job-costing.ts";

type Props = { state: JobCostingState; t: JobCostingText };
const amountFields = ["units", "directMaterials", "directLabour", "labourHours"] as const;
const isAmount = (column: string) => amountFields.some((field) => field === column);

/** One labelled whole-set field. */
function WholeField({ field, state, t }: Props & { field: JobCostingWholeField }) {
  const id = `job-costing-${field}`;
  return (
    <div className="job-costing-field">
      <label htmlFor={id}>{t(`jobCosting.field.${field}`)}</label>
      <Field
        id={id}
        label={t(`jobCosting.field.${field}`)}
        field={field}
        value={state.inputs[field]}
        code={state.issues.get(field)}
        t={t}
        onChange={(value) => state.setWhole(field, value)}
      />
    </div>
  );
}

/** The budget that sets the rate, and the rate itself beside it once it can be calculated. */
function RateBlock(props: Props) {
  const { state, t } = props;
  const rate = state.result?.predeterminedRate;
  return (
    <fieldset className="job-costing-whole">
      <legend>{t("jobCosting.block.rate")}</legend>
      <WholeField field="budgetedOverhead" {...props} />
      <WholeField field="budgetedLabourHours" {...props} />
      <p className="job-costing-rate" aria-live="polite">
        {rate ? (
          <>
            <strong>{t("jobCosting.rate", { rate })}</strong>{" "}
            <span className="job-costing-note">{t("jobCosting.rateNote")}</span>
          </>
        ) : (
          <span className="job-costing-note">{t("jobCosting.rateWaiting")}</span>
        )}
      </p>
    </fieldset>
  );
}

/** One job: its name by position, status, four amounts and the button that removes it. */
function JobRow({
  job,
  index,
  state,
  t,
  onRemove,
}: Props & { job: JobCostingJobInputs; index: number; onRemove: () => void }) {
  const row = t("jobCosting.jobN", { row: index + 1 });
  const id = (field: JobCostingRowField) => `job-costing-${index + 1}-${field}`;
  const label = (field: JobCostingRowField) =>
    t("jobCosting.fieldOf", { row, field: t(`jobCosting.column.${field}`) });
  const code = (field: JobCostingRowField) => state.issues.get(rowSpot(index + 1, field));
  return (
    <tr>
      <th scope="row">J{index + 1}</th>
      <td>
        <select
          id={id("status")}
          aria-label={label("status")}
          required
          aria-invalid={code("status") ? true : undefined}
          aria-describedby={code("status") ? `${id("status")}-issue` : undefined}
          value={job.status}
          onChange={(event) => state.setRowField(index, "status", event.target.value)}
        >
          <option value="">{t("jobCosting.chooseStatus")}</option>
          {jobStatuses.map((status) => (
            <option key={status} value={status}>
              {t(`jobCosting.status.${status}`)}
            </option>
          ))}
        </select>
        <Issue id={`${id("status")}-issue`} field="status" code={code("status")} t={t} />
      </td>
      {amountFields.map((field) => (
        <td key={field} className="num">
          <Field
            id={id(field)}
            label={label(field)}
            field={field}
            value={job[field]}
            code={code(field)}
            t={t}
            onChange={(value) => state.setRowField(index, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("jobCosting.removeRow", { row })}
          onClick={onRemove}
        >
          {t("jobCosting.remove")}
        </button>
      </td>
    </tr>
  );
}

/** The jobs, the add button and the row-count problem. */
function JobTable({ state, t }: Props) {
  const { add, focusNewRow, focusAdd } = useFocusAfterChange(
    state.inputs.jobs.length,
    "job-costing",
    "status",
  );
  return (
    <div className="job-costing-stack">
      <div className="grid-wrap scroll-hint">
        <table className="grid job-costing-table job-costing-jobs">
          <caption>{t("jobCosting.jobsTable")}</caption>
          <thead>
            <tr>
              {(["job", "status", ...amountFields] as const).map((field) => (
                <th key={field} scope="col" className={isAmount(field) ? "num" : undefined}>
                  {t(`jobCosting.column.${field}`)}
                </th>
              ))}
              <th scope="col">
                <span className="visually-hidden">{t("jobCosting.column.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.inputs.jobs.map((job, index) => (
              <JobRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a job is its position; values are controlled.
                key={index}
                {...{ job, index, state, t }}
                onRemove={() => {
                  focusAdd();
                  state.removeRow(index);
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="ui-form-actions">
        <button
          ref={add}
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAdd}
          onClick={() => {
            focusNewRow();
            state.addRow();
          }}
        >
          {t("jobCosting.addRow")}
        </button>
        {!state.canAdd && <span className="job-costing-note">{t("jobCosting.maxRows")}</span>}
        {state.noRows && (
          <span className="ui-error-text" role="alert">
            {t("jobCosting.issue.jobs_out_of_range")}
          </span>
        )}
      </div>
    </div>
  );
}

const assumptions = ["rate", "opening", "simple", "status"] as const;

/** FAMA-29 (D1031): the assumptions, the rate block, the jobs, the actual overhead and MA-15. */
export function JobCostingInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section className="card job-costing-inputs" aria-labelledby="job-costing-inputs">
      <h3 id="job-costing-inputs">{t("jobCosting.inputs")}</h3>
      <div className="job-costing-note">
        <p>{t("jobCosting.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`jobCosting.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      <RateBlock {...props} />
      <JobTable {...props} />
      <WholeField field="actualOverhead" {...props} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("jobCosting.sample")}
        </button>
      </div>
    </section>
  );
}

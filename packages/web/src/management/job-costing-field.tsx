import {
  type JobCostingField,
  type JobCostingIssueCode,
  jobCostingLimit,
} from "@erp/core/contracts/job-costing";
import type { JobCostingKey, JobCostingText } from "./job-costing-labels.ts";

/** The "too small" messages that differ by field; any other code names its own message. */
const tooSmall: Partial<Record<JobCostingField, JobCostingKey>> = {
  budgetedLabourHours: "jobCosting.issue.too_small_hours",
  units: "jobCosting.issue.too_small_units",
};

function issueText(field: JobCostingField, code: JobCostingIssueCode, t: JobCostingText) {
  if (code === "too_small") return t(tooSmall[field] ?? "jobCosting.issue.too_small");
  if (code === "too_large")
    return t("jobCosting.issue.too_large", { limit: jobCostingLimit(field) });
  return t(`jobCosting.issue.${code}`);
}

type IssueProps = { code: JobCostingIssueCode | undefined; t: JobCostingText };

/** A field's problem right below it, read out by `role="alert"`. */
export function Issue({ id, field, code, t }: IssueProps & { id: string; field: JobCostingField }) {
  if (!code) return null;
  return (
    <span id={id} className="ui-error-text" role="alert">
      {issueText(field, code, t)}
    </span>
  );
}

/** One text input and its problem; the label is given by the caller (visible or by `aria-label`). */
export function Field({
  id,
  label,
  field,
  value,
  code,
  t,
  onChange,
}: IssueProps & {
  id: string;
  label: string;
  field: JobCostingField;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={field === "units" ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <Issue id={`${id}-issue`} field={field} code={code} t={t} />
    </>
  );
}

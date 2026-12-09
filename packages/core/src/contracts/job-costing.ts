import { predeterminedRate } from "./job-costing-calc.ts";
import {
  type JobCostingField,
  type JobCostingFieldCode,
  jobCostingFieldIssue,
  jobCostingRowFields,
  jobCostingWholeFields,
} from "./job-costing-field-rule.ts";
import { jobCostingFigures, type JobCostingFigures, shownRate } from "./job-costing-figures.ts";

// FAMA-29 (D1031): job order costing (MA-15). A subpath export of its own (D814) holding the field
// rule and the pure calculation: the page calculates in the browser and the `jobCosting` interpret
// scope recomputes on the server with the same code. The wire schema is job-costing-schema.ts and
// the one-field rule job-costing-field-rule.ts.

export const JOB_COSTING_MAX_ROWS = 5;

export interface JobCostingJobInputs {
  /** One of `jobStatuses`; the field rule refuses any other text. */
  readonly status: string;
  /** Whole units, 1–1,000,000,000. */
  readonly units: string;
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly labourHours: string;
}
export interface JobCostingInputs {
  readonly budgetedOverhead: string;
  /** At least 0.01: the rate divides by it. */
  readonly budgetedLabourHours: string;
  readonly actualOverhead: string;
  /** 1–5 jobs, named J1..J5 by position. */
  readonly jobs: readonly JobCostingJobInputs[];
}
export type JobCostingIssueCode = JobCostingFieldCode | "jobs_out_of_range";
export interface JobCostingIssue {
  /** The job's row, from 1; absent for the three whole-set fields and the row count. */
  readonly row?: number;
  /** Absent for `jobs_out_of_range`. */
  readonly field?: JobCostingField;
  readonly code: JobCostingIssueCode;
}

/** Every field's problem, in the order of the form: the whole-set fields, then each job. */
export function jobCostingFieldIssues(inputs: JobCostingInputs): JobCostingIssue[] {
  const whole = jobCostingWholeFields.flatMap((field): JobCostingIssue[] => {
    const code = jobCostingFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
  const rows = inputs.jobs.flatMap((job, index) =>
    jobCostingRowFields.flatMap((field): JobCostingIssue[] => {
      const code = jobCostingFieldIssue(field, job[field]);
      return code ? [{ row: index + 1, field, code }] : [];
    }),
  );
  return [...whole, ...rows];
}

/** The 1–5 job count first, then the field problems. There is no whole-set rule (D1031). */
export function jobCostingIssues(inputs: JobCostingInputs): JobCostingIssue[] {
  const count = inputs.jobs.length;
  if (count < 1 || count > JOB_COSTING_MAX_ROWS) return [{ code: "jobs_out_of_range" }];
  return jobCostingFieldIssues(inputs);
}

export type JobCostingResult =
  | JobCostingFigures
  | { readonly status: "invalid"; readonly issues: readonly JobCostingIssue[] };

/** MA-15's figures, or the field problems the page shows beside each cell. */
export function calculateJobCosting(inputs: JobCostingInputs): JobCostingResult {
  const issues = jobCostingIssues(inputs);
  return issues.length ? { status: "invalid", issues } : jobCostingFigures(inputs);
}

/**
 * The shown predetermined rate from the two budget fields alone, so the page can show it beside
 * them before the jobs and the actual overhead are valid; undefined while either is invalid.
 */
export function jobCostingRate(
  budget: Pick<JobCostingInputs, "budgetedOverhead" | "budgetedLabourHours">,
): string | undefined {
  const fields = ["budgetedOverhead", "budgetedLabourHours"] as const;
  if (fields.some((field) => jobCostingFieldIssue(field, budget[field]))) return undefined;
  return shownRate(predeterminedRate(budget));
}

export { jobCostingExact } from "./job-costing-calc.ts";
export {
  hundredths,
  jobCostingFieldIssue,
  jobCostingLimit,
  jobCostingRowFields,
  jobCostingWholeFields,
  jobStatuses,
} from "./job-costing-field-rule.ts";
export type {
  JobCostingField,
  JobCostingFieldCode,
  JobCostingRowField,
  JobCostingWholeField,
  JobStatus,
} from "./job-costing-field-rule.ts";
export type { ExactJob, ExactJobCosting, OverheadEffect, Ratio } from "./job-costing-calc.ts";
export { jobCostingFigures } from "./job-costing-figures.ts";
export type { JobCostingFigures, JobFigures, JobTotals } from "./job-costing-figures.ts";

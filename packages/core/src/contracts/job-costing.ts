import { hundredths, predeterminedRate } from "./job-costing-calc.ts";
import { jobCostingFigures, type JobCostingFigures, shownRate } from "./job-costing-figures.ts";

// FAMA-29 (D1031): job order costing (MA-15). A subpath export of its own (D814) holding the field
// rule and the pure calculation: the page calculates in the browser and the `jobCosting` interpret
// scope recomputes on the server with the same code. The wire schema is job-costing-schema.ts.

export const jobStatuses = ["sold", "finished", "inProcess"] as const;
export type JobStatus = (typeof jobStatuses)[number];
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
export const jobCostingWholeFields = [
  "budgetedOverhead",
  "budgetedLabourHours",
  "actualOverhead",
] as const;
export const jobCostingRowFields = [
  "status",
  "units",
  "directMaterials",
  "directLabour",
  "labourHours",
] as const;
export type JobCostingWholeField = (typeof jobCostingWholeFields)[number];
export type JobCostingRowField = (typeof jobCostingRowFields)[number];
export type JobCostingField = JobCostingWholeField | JobCostingRowField;

/** Every decimal's bounds in hundredths: 0 (0.01 for the budgeted hours) to 999,999,999.99. */
const AMOUNT_MAX = 99_999_999_999n;
const UNITS_MAX = 1_000_000_000n;
/** Any sign, so a negative reads as too small; the integer part is capped to keep checks exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;
const INTEGER = /^-?(?:0|[1-9]\d{0,11})$/u;

/** The upper limit as text, for the page's "too large" message. */
export const jobCostingLimit = (field: JobCostingField) =>
  field === "units" ? "1,000,000,000" : "999,999,999.99";

export type JobCostingFieldCode =
  | "invalid_decimal"
  | "invalid_integer"
  | "too_large"
  | "too_small"
  | "unknown_status";
export type JobCostingIssueCode = JobCostingFieldCode | "jobs_out_of_range";
export interface JobCostingIssue {
  /** The job's row, from 1; absent for the three whole-set fields and the row count. */
  readonly row?: number;
  /** Absent for `jobs_out_of_range`. */
  readonly field?: JobCostingField;
  readonly code: JobCostingIssueCode;
}

function rangeIssue(size: bigint, min: bigint, max: bigint): JobCostingFieldCode | undefined {
  if (size < min) return "too_small";
  return size > max ? "too_large" : undefined;
}

/** The problem with one field's text, or undefined when it is well-formed and in range (D900). */
export function jobCostingFieldIssue(
  field: JobCostingField,
  value: unknown,
): JobCostingFieldCode | undefined {
  if (field === "status")
    return jobStatuses.some((status) => status === value) ? undefined : "unknown_status";
  if (field === "units") {
    if (typeof value !== "string" || !INTEGER.test(value)) return "invalid_integer";
    return rangeIssue(BigInt(value), 1n, UNITS_MAX);
  }
  if (typeof value !== "string" || !DECIMAL.test(value)) return "invalid_decimal";
  return rangeIssue(hundredths(value), field === "budgetedLabourHours" ? 1n : 0n, AMOUNT_MAX);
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

export { hundredths, jobCostingExact } from "./job-costing-calc.ts";
export type { ExactJob, ExactJobCosting, OverheadEffect, Ratio } from "./job-costing-calc.ts";
export { jobCostingFigures } from "./job-costing-figures.ts";
export type { JobCostingFigures, JobFigures, JobTotals } from "./job-costing-figures.ts";

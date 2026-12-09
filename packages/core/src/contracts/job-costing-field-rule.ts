// FAMA-29 (D1031): MA-15's field rule, in a module of its own so that a calculator that calls it
// (MA-16's variable costing, FAMA-39) does not also load the job costing calculation (D814).
// job-costing.ts re-exports every name here.

/** A well-formed amount of at most two places as whole hundredths, keeping its sign. */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

export const jobStatuses = ["sold", "finished", "inProcess"] as const;
export type JobStatus = (typeof jobStatuses)[number];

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

import {
  hundredths,
  type JobCostingFieldCode,
  jobCostingFieldIssue,
} from "./job-costing-field-rule.ts";
import {
  type SupportAllocationBasis,
  type SupportAllocationFigures,
  supportAllocationShown,
} from "./support-allocation-calc.ts";

// FAMA-42 (D1120): MA-17's support department cost allocation by the direct, step-down and
// reciprocal methods. A subpath export of its own (D814) holding the field rules and the pure
// calculation: the page calculates in the browser and the `supportAllocation` interpret scope
// recomputes on the server with the same code. MA-15's field rule (`jobCostingFieldIssue`,
// D1095) is called, never copied. The wire schema is support-allocation-schema.ts, the three
// methods -calc.ts and the exact reciprocal solve -solve.ts. Department names are the page's own
// and never reach this module.

export const MIN_DEPARTMENTS = 2;
export const MAX_DEPARTMENTS = 3;

/**
 * One support department as typed, in step-down order. `toServices` has a slot for every support
 * department in input order, its own slot left empty; `toProduction` one per production one.
 * Shares are percentages with at most two places.
 */
export interface SupportServiceInput {
  readonly cost: string;
  readonly toServices: readonly string[];
  readonly toProduction: readonly string[];
}
export interface SupportAllocationInput {
  readonly services: readonly SupportServiceInput[];
  readonly productionCount: number;
}

export type SupportAllocationFieldCode =
  | Exclude<JobCostingFieldCode, "unknown_status" | "invalid_integer">
  | "required"
  | "sum_not_100"
  | "production_share_required";
export type SupportAllocationPath =
  | readonly ["services", number]
  | readonly ["services", number, "cost"]
  | readonly ["services", number, "toServices" | "toProduction", number];
export interface SupportAllocationIssue {
  readonly path: SupportAllocationPath;
  readonly code: SupportAllocationFieldCode;
}

/** 100.00 % in basis points. */
export const FULL_SHARE = 10_000n;

/** A cost (0.00 to 999,999,999.99) or a share (0.00 to 100.00): empty is "required". */
function decimalIssue(value: string, max?: bigint): SupportAllocationFieldCode | undefined {
  if (value.trim() === "") return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  if (code) return code as SupportAllocationFieldCode;
  return max !== undefined && hundredths(value) > max ? "too_large" : undefined;
}

const sumOf = (values: readonly string[]) => values.reduce((a, v) => a + hundredths(v), 0n);

/** One support department's problems: its cost, each share, then the row's totals. */
function serviceIssues(row: SupportServiceInput, index: number): SupportAllocationIssue[] {
  const found: SupportAllocationIssue[] = [];
  const cost = decimalIssue(row.cost);
  if (cost) found.push({ path: ["services", index, "cost"], code: cost });
  const cells = [
    ...row.toServices.map((value, j) => ["toServices", j, value] as const),
    ...row.toProduction.map((value, k) => ["toProduction", k, value] as const),
  ].filter(([field, j]) => field === "toProduction" || j !== index);
  for (const [field, j, value] of cells) {
    const code = decimalIssue(value, FULL_SHARE);
    if (code) found.push({ path: ["services", index, field, j], code });
  }
  if (found.some(({ path }) => path.length === 4)) return found;
  const shares = cells.map(([, , value]) => value);
  if (sumOf(shares) !== FULL_SHARE) found.push({ path: ["services", index], code: "sum_not_100" });
  else if (sumOf(row.toProduction) === 0n)
    found.push({ path: ["services", index], code: "production_share_required" });
  return found;
}

/** Every field's problem, in the order of the form; the counts and shape are the schema's. */
export function supportAllocationFieldIssues(
  input: SupportAllocationInput,
): SupportAllocationIssue[] {
  return input.services.flatMap(serviceIssues);
}

/** Some field is empty, malformed or out of range, or a row does not add up; nothing is shown. */
export interface SupportAllocationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SupportAllocationIssue[];
}
export type SupportAllocationResult = SupportAllocationFigures | SupportAllocationFieldProblems;

/** The input as cents and basis points (own slot 0); only for input without field issues. */
export function supportAllocationBasis(input: SupportAllocationInput): SupportAllocationBasis {
  return {
    services: input.services.map((row, i) => ({
      cost: hundredths(row.cost),
      toServices: row.toServices.map((value, j) => (j === i ? 0n : hundredths(value))),
      toProduction: row.toProduction.map(hundredths),
    })),
  };
}

/** MA-17's three allocations side by side. */
export function calculateSupportAllocation(input: SupportAllocationInput): SupportAllocationResult {
  const issues = supportAllocationFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return supportAllocationShown(supportAllocationBasis(input));
}

export {
  type SupportAllocationBasis,
  type SupportAllocationFigures,
  type SupportServiceFigures,
  supportAllocationShown,
} from "./support-allocation-calc.ts";

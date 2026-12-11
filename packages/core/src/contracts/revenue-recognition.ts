import {
  hundredths,
  type JobCostingFieldCode,
  jobCostingFieldIssue,
} from "./job-costing-field-rule.ts";
import {
  type RevenueRecognitionBasis,
  type RevenueRecognitionFigures,
  revenueRecognitionShown,
} from "./revenue-recognition-calc.ts";

// FAMA-41 (D1103): revenue recognition's five steps for one contract (FA-21). A subpath export of
// its own (D814) holding the field rules and the pure calculation: the page calculates in the
// browser and the `revenueRecognition` interpret scope recomputes on the server with the same
// code. MA-15's field rule (`jobCostingFieldIssue`, D1095) is called, never copied. The wire
// schema is revenue-recognition-schema.ts and the exact and shown layers -calc.ts. Obligation
// names are the page's own and never reach this module.

export const revenueMethods = ["point", "over"] as const;
export type RevenueMethod = (typeof revenueMethods)[number];
export const MAX_OBLIGATIONS = 5;

/** One performance obligation as typed: `satisfied` is for `point`, `progress` (%) for `over`. */
export interface RevenueObligationInput {
  readonly ssp: string;
  readonly method: RevenueMethod;
  readonly satisfied: boolean;
  readonly progress: string;
}
export interface RevenueRecognitionInput {
  readonly transactionPrice: string;
  readonly obligations: readonly RevenueObligationInput[];
  readonly received: string;
}

export type RevenueRecognitionFieldCode =
  | Exclude<JobCostingFieldCode, "unknown_status" | "invalid_integer">
  | "required"
  | "not_applicable";
export type RevenueRecognitionPath =
  | readonly ["transactionPrice" | "received" | "obligations"]
  | readonly ["obligations", number, "ssp" | "satisfied" | "progress"];
export interface RevenueRecognitionIssue {
  readonly path: RevenueRecognitionPath;
  readonly code: RevenueRecognitionFieldCode;
}

/** 100.00 % in basis points. */
const FULL_PROGRESS = 10_000n;

/** An amount: empty is "required", then MA-15's rule from 0.01 (`positive`) or from 0.00. */
function amountIssue(value: string, positive: boolean): RevenueRecognitionFieldCode | undefined {
  if (value.trim() === "") return "required";
  const rule = positive ? "budgetedLabourHours" : "budgetedOverhead";
  return jobCostingFieldIssue(rule, value) as RevenueRecognitionFieldCode | undefined;
}

/** The progress of an `over` obligation, 0.00 to 100.00; a `point` one leaves it empty. */
function progressIssue({ method, progress }: RevenueObligationInput) {
  if (method === "point") return progress.trim() === "" ? undefined : "not_applicable";
  const code = amountIssue(progress, false);
  if (code) return code;
  return hundredths(progress) > FULL_PROGRESS ? "too_large" : undefined;
}

/** One obligation's problems, in the order of its row. */
function obligationIssues(row: RevenueObligationInput, index: number): RevenueRecognitionIssue[] {
  const found: RevenueRecognitionIssue[] = [];
  const ssp = amountIssue(row.ssp, true);
  if (ssp) found.push({ path: ["obligations", index, "ssp"], code: ssp });
  if (row.method === "over" && row.satisfied)
    found.push({ path: ["obligations", index, "satisfied"], code: "not_applicable" });
  const progress = progressIssue(row);
  if (progress) found.push({ path: ["obligations", index, "progress"], code: progress });
  return found;
}

/** Every field's problem, in the order of the form. */
export function revenueRecognitionFieldIssues(
  input: RevenueRecognitionInput,
): RevenueRecognitionIssue[] {
  const found: RevenueRecognitionIssue[] = [];
  const price = amountIssue(input.transactionPrice, true);
  if (price) found.push({ path: ["transactionPrice"], code: price });
  const count = input.obligations.length;
  if (count === 0) found.push({ path: ["obligations"], code: "too_small" });
  if (count > MAX_OBLIGATIONS) found.push({ path: ["obligations"], code: "too_large" });
  found.push(...input.obligations.flatMap(obligationIssues));
  const received = amountIssue(input.received, false);
  if (received) found.push({ path: ["received"], code: received });
  return found;
}

/** Some field is empty, malformed or out of range; nothing is calculated. */
export interface RevenueRecognitionFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly RevenueRecognitionIssue[];
}
export type RevenueRecognitionResult = RevenueRecognitionFigures | RevenueRecognitionFieldProblems;

/** The input as cents and basis points; only for input without field issues. */
export function revenueRecognitionBasis(input: RevenueRecognitionInput): RevenueRecognitionBasis {
  return {
    transactionPrice: hundredths(input.transactionPrice),
    obligations: input.obligations.map((row) => ({
      ssp: hundredths(row.ssp),
      method: row.method,
      satisfied: row.satisfied,
      progressBp: row.method === "over" ? hundredths(row.progress) : 0n,
    })),
    received: hundredths(input.received),
  };
}

/** FA-21's allocation, recognised revenue and the gap between received and recognised. */
export function calculateRevenueRecognition(
  input: RevenueRecognitionInput,
): RevenueRecognitionResult {
  const issues = revenueRecognitionFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return revenueRecognitionShown(revenueRecognitionBasis(input));
}

/** Whether the stand-alone total exceeds the price (a discount), falls short (a premium) or equals it. */
export type RevenuePricing = "discount" | "premium" | "none";
export interface RevenueRecognitionClaims {
  readonly pricing: RevenuePricing;
}

/**
 * AUDIT-03 (D1145): the pricing claim FA-21 may make, from the sign of `discount` in cents. The
 * page, the ✦ answer and the scope's claims instruction all read it:
 * - `pricing` → `revenue.discount` / `revenue.premium` (nothing for `none`), the ✦ allocation
 *   sentence's discount or premium clause, and the instruction on which of the two to say.
 */
export function revenueRecognitionClaims(
  result: Pick<RevenueRecognitionFigures, "discount">,
): RevenueRecognitionClaims {
  const discount = hundredths(result.discount);
  return { pricing: discount > 0n ? "discount" : discount < 0n ? "premium" : "none" };
}

export {
  allocateByLargestRemainder,
  type RevenueGapSide,
  type RevenueObligationFigures,
  type RevenueRecognitionBasis,
  type RevenueRecognitionFigures,
  revenueRecognitionShown,
} from "./revenue-recognition-calc.ts";

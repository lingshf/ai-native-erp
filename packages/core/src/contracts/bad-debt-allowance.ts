import { z } from "zod";
import {
  badDebtAllowanceFigures,
  type BadDebtAllowanceFigures,
} from "./bad-debt-allowance-shown.ts";

// FAMA-18 (D944): the allowance for doubtful accounts by the ageing method (FA-7). A subpath export
// of its own (D814) holding the one input rule and the pure calculation: the page calculates in the
// browser and the `badDebtAllowance` interpret scope recomputes on the server with the same code.
export interface BadDebtBucket {
  /** 1–40 UTF-16 units as typed, not blank. */
  readonly label: string;
  readonly balance: string;
  /** Percent, 0..100. */
  readonly rate: string;
}
export interface BadDebtAllowanceInputs {
  readonly buckets: readonly BadDebtBucket[];
  /** The allowance before adjustment: a credit balance is positive, a debit balance negative. */
  readonly existingAllowance: string;
}
export type BadDebtAllowanceField = keyof BadDebtBucket | "existingAllowance";

export const BAD_DEBT_ALLOWANCE_MAX_BUCKETS = 8;
/** The request's own cap; 9..16 buckets reach the calculation and are refused there (D912). */
const MAX_SENT_BUCKETS = 16;
const MAX_LABEL = 40;

/** Each numeric field's shape and upper bound (D944 ③); only the existing allowance may be negative. */
const rules = {
  balance: { pattern: /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u, limit: "1000000000000" },
  rate: { pattern: /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/u, limit: "100" },
  existingAllowance: { pattern: /^-?(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u, limit: "1000000000000" },
} as const;
/** D1289: the numeric field's rule takes a minus sign, so its input needs the full keyboard. */
export const isBadDebtAllowanceSignedField = (field: BadDebtAllowanceField) =>
  field !== "label" && rules[field].pattern.test("-1");

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.replace(/^-/u, "").split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type BadDebtAllowanceFieldCode = "invalid_label" | "invalid_decimal" | "too_large";
export type BadDebtAllowanceIssueCode = BadDebtAllowanceFieldCode | "buckets_out_of_range";
export interface BadDebtAllowanceIssue {
  /** The bucket's row, from 1; absent for the existing allowance and for the bucket count. */
  readonly row?: number;
  /** Absent for `buckets_out_of_range`. */
  readonly field?: BadDebtAllowanceField;
  readonly code: BadDebtAllowanceIssueCode;
}

/** A label is 1–40 UTF-16 units as typed, spaces included, and not blank. */
const labelIssue = (value: unknown): BadDebtAllowanceFieldCode | undefined =>
  typeof value === "string" && value.trim() !== "" && value.length <= MAX_LABEL
    ? undefined
    : "invalid_label";

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function badDebtAllowanceFieldIssue(
  field: BadDebtAllowanceField,
  value: unknown,
): BadDebtAllowanceFieldCode | undefined {
  if (field === "label") return labelIssue(value);
  const rule = rules[field];
  if (typeof value !== "string" || !rule.pattern.test(value)) return "invalid_decimal";
  return exceeds(value, rule.limit) ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form; the bucket count is not checked here. */
export function badDebtAllowanceFieldIssues(
  inputs: BadDebtAllowanceInputs,
): BadDebtAllowanceIssue[] {
  const buckets = inputs.buckets.flatMap((bucket, index) =>
    (["label", "balance", "rate"] as const).flatMap((field): BadDebtAllowanceIssue[] => {
      const code = badDebtAllowanceFieldIssue(field, bucket[field]);
      return code ? [{ row: index + 1, field, code }] : [];
    }),
  );
  const existing = badDebtAllowanceFieldIssue("existingAllowance", inputs.existingAllowance);
  return existing ? [...buckets, { field: "existingAllowance", code: existing }] : buckets;
}

/** The field problems, then the whole-set rule: 1..8 buckets. Only the calculation runs it. */
export function badDebtAllowanceIssues(inputs: BadDebtAllowanceInputs): BadDebtAllowanceIssue[] {
  const count = inputs.buckets.length;
  const outOfRange = count < 1 || count > BAD_DEBT_ALLOWANCE_MAX_BUCKETS;
  const fields = badDebtAllowanceFieldIssues(inputs);
  return outOfRange ? [...fields, { code: "buckets_out_of_range" }] : fields;
}

const text = z.string().max(40);
/** `.length` counts UTF-16 units; Zod's `max` counts code points, so it cannot hold this cap. */
const label = z.string().refine((value) => value.length <= MAX_LABEL, "invalid_label");
const buckets = z.array(z.strictObject({ label, balance: text, rate: text })).max(MAX_SENT_BUCKETS);
/**
 * Exactly these fields, each by the rule above; the 1..8 bucket count is the calculation's
 * (D944 ⑦). A `result` sent along is an unknown key and fails.
 */
export const badDebtAllowanceInputSchema = z
  .strictObject({ buckets, existingAllowance: text })
  .superRefine((inputs, context) => {
    for (const { row, field = "", code } of badDebtAllowanceFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: row === undefined ? [field] : ["buckets", row - 1, field],
        message: code,
      });
  });

export type BadDebtAllowanceResult =
  | BadDebtAllowanceFigures
  | { readonly status: "invalid"; readonly issues: readonly BadDebtAllowanceIssue[] };

/** The allowance of FA-7 and this period's adjustment, or the problems when an input breaks a rule. */
export function calculateBadDebtAllowance(inputs: BadDebtAllowanceInputs): BadDebtAllowanceResult {
  const issues = badDebtAllowanceIssues(inputs);
  return issues.length ? { status: "invalid", issues } : badDebtAllowanceFigures(inputs);
}

export type {
  BadDebtAdjustment,
  BadDebtAllowanceFigures,
  BadDebtAllowanceRatio,
  BadDebtBucketShown,
} from "./bad-debt-allowance-shown.ts";
export { badDebtAllowanceExact, type BadDebtAllowanceExact } from "./bad-debt-allowance-shown.ts";

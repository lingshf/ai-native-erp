import { z } from "zod";
import { flexibleBudgetFigures, type FlexibleBudgetFigures } from "./flexible-budget-calc.ts";

// FAMA-12 (D903): flexible budget and overhead variances (MA-5). A subpath export of its own
// (D814) holding the one input rule and the pure calculation: the page calculates in the browser
// and the `flexibleBudget` interpret scope recomputes on the server with the same code.
export const flexibleBudgetInputKeys = [
  "budgetUnits",
  "actualUnits",
  "standardPrice",
  "actualPrice",
  "standardMaterialPerUnit",
  "standardLaborPerUnit",
  "standardHoursPerUnit",
  "variableOverheadRate",
  "fixedOverheadBudget",
  "actualMaterial",
  "actualLabor",
  "actualHours",
  "actualVariableOverhead",
  "actualFixedOverhead",
] as const;
export type FlexibleBudgetInputKey = (typeof flexibleBudgetInputKeys)[number];
export type FlexibleBudgetInputs = Readonly<Record<FlexibleBudgetInputKey, string>>;
/** Money takes two places; volumes, hours and the overhead rate take six (as in cvp.ts). */
export const flexibleBudgetQuantityKeys: ReadonlySet<FlexibleBudgetInputKey> = new Set([
  "budgetUnits",
  "actualUnits",
  "standardHoursPerUnit",
  "variableOverheadRate",
  "actualHours",
]);
/** Divisors: the budgeted hours are budget units × standard hours per unit. */
const positiveKeys: ReadonlySet<FlexibleBudgetInputKey> = new Set([
  "budgetUnits",
  "standardHoursPerUnit",
]);
const AMOUNT = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const QUANTITY = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,6})?$/u;
/** 1,000,000,000,000: the only well-formed thirteen-digit integer part that is in range. */
const LIMIT_INTEGER = "1000000000000";

/**
 * Compared as text, never through Number: 1000000000000.000001 rounds to the limit as a double.
 * The patterns above already refuse a fourteenth integer digit and leading zeros.
 */
function exceedsLimit(value: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < LIMIT_INTEGER.length) return false;
  return integer !== LIMIT_INTEGER || /[1-9]/u.test(fraction);
}

export type FlexibleBudgetIssueCode = "invalid_decimal" | "too_large" | "not_positive";
export interface FlexibleBudgetIssue {
  readonly key: FlexibleBudgetInputKey;
  readonly code: FlexibleBudgetIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function flexibleBudgetFieldIssue(
  key: FlexibleBudgetInputKey,
  value: unknown,
): FlexibleBudgetIssueCode | undefined {
  const pattern = flexibleBudgetQuantityKeys.has(key) ? QUANTITY : AMOUNT;
  if (typeof value !== "string" || !pattern.test(value)) return "invalid_decimal";
  if (exceedsLimit(value)) return "too_large";
  if (positiveKeys.has(key) && !/[1-9]/u.test(value)) return "not_positive";
  return undefined;
}

/** Every field's problem, in the order of the form. */
export function flexibleBudgetIssues(
  inputs: Partial<Record<FlexibleBudgetInputKey, unknown>>,
): FlexibleBudgetIssue[] {
  return flexibleBudgetInputKeys.flatMap((key) => {
    const code = flexibleBudgetFieldIssue(key, inputs[key]);
    return code ? [{ key, code }] : [];
  });
}

/** Exactly the fourteen fields, each by the rule above; anything else fails. */
export const flexibleBudgetInputSchema = z
  .strictObject(
    Object.fromEntries(flexibleBudgetInputKeys.map((key) => [key, z.string().max(40)])) as Record<
      FlexibleBudgetInputKey,
      z.ZodString
    >,
  )
  .superRefine((inputs, context) => {
    for (const { key, code } of flexibleBudgetIssues(inputs))
      context.addIssue({ code: "custom", path: [key], message: code });
  });

export type FlexibleBudgetResult =
  | FlexibleBudgetFigures
  | { readonly status: "invalid"; readonly issues: readonly FlexibleBudgetIssue[] };

/** The two tables of MA-5, or the field problems when an input breaks the rule. */
export function calculateFlexibleBudget(inputs: FlexibleBudgetInputs): FlexibleBudgetResult {
  const issues = flexibleBudgetIssues(inputs);
  return issues.length ? { status: "invalid", issues } : flexibleBudgetFigures(inputs);
}

export type {
  FlexibleBudgetFigures,
  FlexibleBudgetOverhead,
  FlexibleBudgetRow,
  FlexibleBudgetRowKey,
  FlexibleBudgetVariance,
  FlexibleBudgetVerdict,
  OverheadVarianceKind,
} from "./flexible-budget-calc.ts";
export { flexibleBudgetRowKeys, overheadVarianceKinds } from "./flexible-budget-calc.ts";

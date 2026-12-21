import { z } from "zod";
import {
  capitalBudgetFigures,
  type CapitalBudgetFigures,
  npvExact,
} from "./capital-budgeting-calc.ts";

// FAMA-13 (D904): capital budgeting (MA-6). A subpath export of its own (D814) holding the one
// input rule and the pure calculation: the page calculates in the browser and the `capitalBudget`
// interpret scope recomputes on the server with the same code.
export interface CapitalBudgetInputs {
  /** Paid at the start; more than 0, two places at most. */
  readonly initialInvestment: string;
  /** A percentage from 0 to 100, four places at most. */
  readonly discountRate: string;
  /** The net cash flow at the end of each year, from year 1; two places, may be negative. */
  readonly cashFlows: readonly string[];
}
export type CapitalBudgetField = keyof CapitalBudgetInputs;
/** The field that may be negative: a year's net cash flow (D1303, for the phone keyboard). */
export const isCapitalBudgetSignedField = (field: CapitalBudgetField) => field === "cashFlows";
export const CAPITAL_BUDGET_MAX_YEARS = 30;
/** The request's own cap; 31..60 years reach the calculation and are refused there (D912). */
const MAX_SENT_YEARS = 60;

const AMOUNT = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const SIGNED_AMOUNT = /^-?(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const RATE = /^(?:0|[1-9]\d{0,2})(?:\.\d{1,4})?$/u;
/** The only well-formed integer parts at the limit's length that are in range. */
const AMOUNT_LIMIT = "1000000000000";
const RATE_LIMIT = "100";

/**
 * Compared as text, never through Number: 1000000000000.01 is a double away from the limit only
 * by luck. The patterns already refuse a longer integer part and leading zeros.
 */
function exceeds(unsigned: string, limit: string): boolean {
  const [integer = "", fraction = ""] = unsigned.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type CapitalBudgetIssueCode =
  | "invalid_decimal"
  | "too_large"
  | "not_positive"
  | "years_out_of_range";
export interface CapitalBudgetIssue {
  readonly field: CapitalBudgetField;
  /** For a cash flow, its year (1 for the first). */
  readonly year?: number;
  readonly code: CapitalBudgetIssueCode;
}
type FieldCode = Exclude<CapitalBudgetIssueCode, "years_out_of_range">;

export function investmentIssue(value: unknown): FieldCode | undefined {
  if (typeof value !== "string" || !AMOUNT.test(value)) return "invalid_decimal";
  if (exceeds(value, AMOUNT_LIMIT)) return "too_large";
  return /[1-9]/u.test(value) ? undefined : "not_positive";
}

export function rateIssue(value: unknown): FieldCode | undefined {
  if (typeof value !== "string" || !RATE.test(value)) return "invalid_decimal";
  return exceeds(value, RATE_LIMIT) ? "too_large" : undefined;
}

export function cashFlowIssue(value: unknown): FieldCode | undefined {
  if (typeof value !== "string" || !SIGNED_AMOUNT.test(value)) return "invalid_decimal";
  return exceeds(value.replace(/^-/u, ""), AMOUNT_LIMIT) ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form; the number of years is not checked here. */
export function capitalBudgetFieldIssues(
  inputs: Partial<Record<CapitalBudgetField, unknown>>,
): CapitalBudgetIssue[] {
  const flows = Array.isArray(inputs.cashFlows) ? inputs.cashFlows : [];
  const investment = investmentIssue(inputs.initialInvestment);
  const rate = rateIssue(inputs.discountRate);
  return [
    ...(investment ? [{ field: "initialInvestment" as const, code: investment }] : []),
    ...(rate ? [{ field: "discountRate" as const, code: rate }] : []),
    ...flows.flatMap((flow: unknown, index) => {
      const code = cashFlowIssue(flow);
      return code ? [{ field: "cashFlows" as const, year: index + 1, code }] : [];
    }),
  ];
}

/** The field problems, then 1..30 years: a longer project is refused, never cut. */
export function capitalBudgetIssues(inputs: CapitalBudgetInputs): CapitalBudgetIssue[] {
  const years = inputs.cashFlows.length;
  const inRange = years >= 1 && years <= CAPITAL_BUDGET_MAX_YEARS;
  return [
    ...capitalBudgetFieldIssues(inputs),
    ...(inRange ? [] : [{ field: "cashFlows" as const, code: "years_out_of_range" as const }]),
  ];
}

/** Exactly the three fields, each by the rule above; the year limit is the scope's (`maxRows`). */
export const capitalBudgetInputSchema = z
  .strictObject({
    initialInvestment: z.string().max(40),
    discountRate: z.string().max(40),
    cashFlows: z.array(z.string().max(40)).min(1).max(MAX_SENT_YEARS),
  })
  .superRefine((inputs, context) => {
    for (const { field, year, code } of capitalBudgetFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: year === undefined ? [field] : [field, year - 1],
        message: code,
      });
  });

export type CapitalBudgetResult =
  | CapitalBudgetFigures
  | { readonly status: "invalid"; readonly issues: readonly CapitalBudgetIssue[] };

/** The five measures and the yearly table of MA-6, or the problems when an input breaks a rule. */
export function calculateCapitalBudget(inputs: CapitalBudgetInputs): CapitalBudgetResult {
  const issues = capitalBudgetIssues(inputs);
  return issues.length ? { status: "invalid", issues } : capitalBudgetFigures(inputs);
}

export type {
  CapitalBudgetFigures,
  CapitalBudgetIrr,
  CapitalBudgetIrrReason,
  CapitalBudgetYear,
} from "./capital-budgeting-calc.ts";
export { npvExact } from "./capital-budgeting-calc.ts";

/**
 * The sign of the exact net present value at the discount rate, and whether the shown `npv`
 * rounds to 0.00 though that sign is not zero.
 */
export interface CapitalBudgetClaims {
  readonly npvAtRate: "positive" | "zero" | "negative";
  readonly shownNpvRounded: boolean;
}

const signOf = (value: bigint): CapitalBudgetClaims["npvAtRate"] => {
  if (value > 0n) return "positive";
  return value < 0n ? "negative" : "zero";
};

/**
 * AUDIT-12 (D1161) MA6-1: whether the project earns more, exactly or less than the discount
 * rate is the sign of the unrounded NPV, never of the shown amount. Only for a valid result.
 */
export function capitalBudgetClaims(
  inputs: CapitalBudgetInputs,
  result: CapitalBudgetFigures,
): CapitalBudgetClaims {
  const npvAtRate = signOf(npvExact(inputs, inputs.discountRate).numerator);
  const shownZero = BigInt(result.npv.replace(".", "")) === 0n;
  return { npvAtRate, shownNpvRounded: shownZero && npvAtRate !== "zero" };
}

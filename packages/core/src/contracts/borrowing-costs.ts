import {
  type BorrowingCostsFigures,
  type BorrowingCostsUnits,
  borrowingCostsFigures,
} from "./borrowing-costs-calc.ts";
import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";

// FAMA-50 (D1149): FA-25's borrowing costs capitalisation. A subpath export of its own (D814)
// holding the field rules and the pure calculation: the page calculates in the browser and the
// `borrowingCosts` interpret scope recomputes on the server with the same code. MA-15's amount
// rule (`jobCostingFieldIssue`, D1095) is called, never copied. The wire schema is
// borrowing-costs-schema.ts, the exact calculation -calc.ts and the claim gate -claims.ts. Rows
// have no names: they are numbered.

export const MAX_GENERAL_ROWS = 3;
export const MAX_EXPENDITURES = 5;

/** An interruption from one month to another; abnormal ones of over 3 months suspend. */
export interface BorrowingCostsInterruption {
  readonly from: string;
  readonly to: string;
  readonly abnormal: boolean;
}
/** Principal 0 means there is no specific borrowing; rates are percentages, the yield monthly. */
export interface BorrowingCostsSpecific {
  readonly principal: string;
  readonly rate: string;
  readonly idleYield: string;
}
export interface BorrowingCostsGeneralRow {
  readonly principal: string;
  readonly rate: string;
}
export interface BorrowingCostsExpenditure {
  readonly month: string;
  readonly amount: string;
}
/** One year's capitalisation period s to e, months as whole numbers 1 to 12. */
export interface BorrowingCostsInput {
  readonly start: string;
  readonly end: string;
  readonly interruption: BorrowingCostsInterruption | null;
  readonly specific: BorrowingCostsSpecific;
  readonly general: readonly BorrowingCostsGeneralRow[];
  readonly expenditures: readonly BorrowingCostsExpenditure[];
}

export type BorrowingCostsFieldCode =
  | "required"
  | "invalid"
  | "out_of_range"
  | "too_large"
  | "order"
  | "outside"
  | "idle_rate";
/** `["end"]` and `["interruption", "to"]` carry `order`; `["specific", "idleYield"]` `idle_rate`. */
export type BorrowingCostsPath =
  | readonly ["start" | "end"]
  | readonly ["interruption", "from" | "to"]
  | readonly ["specific", keyof BorrowingCostsSpecific]
  | readonly ["general", number, keyof BorrowingCostsGeneralRow]
  | readonly ["expenditures", number, keyof BorrowingCostsExpenditure];
export interface BorrowingCostsIssue {
  readonly path: BorrowingCostsPath;
  readonly code: BorrowingCostsFieldCode;
}

type Code = BorrowingCostsFieldCode | undefined;
const WHOLE = /^\d+$/u;
const PERCENT = /^\d+(?:\.\d{1,2})?$/u;
const HUNDRED_PERCENT = 10_000n;
const blank = (value: string) => value.trim() === "";

/** A month of the year, 1 to 12. */
function monthIssue(value: string): Code {
  if (blank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  const month = BigInt(value);
  return month < 1n || month > 12n ? "out_of_range" : undefined;
}

/** An amount up to 999,999,999.99 by MA-15's rule, from 0.00 or (positive) from 0.01. */
function amountIssue(value: string, positive = false): Code {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue(positive ? "budgetedLabourHours" : "budgetedOverhead", value);
  if (code === "invalid_decimal") return "invalid";
  if (code === "too_large") return code;
  return code ? "out_of_range" : undefined;
}

/** A percentage of 0 to 100 with at most two places. */
function percentIssue(value: string): Code {
  if (blank(value)) return "required";
  if (!PERCENT.test(value)) return "invalid";
  return hundredths(value) > HUNDRED_PERCENT ? "out_of_range" : undefined;
}

const issue = (path: BorrowingCostsPath, code: Code): BorrowingCostsIssue[] =>
  code ? [{ path, code }] : [];
/** The valid period [s, e], or null when either end has a problem or e < s. */
type Period = { readonly start: number; readonly end: number } | null;
const outside = (period: Period, month: string) =>
  period && (Number(month) < period.start || Number(month) > period.end) ? "outside" : undefined;

/** Both ends, then `order` on the end month once both are valid. */
function periodIssues({ start, end }: BorrowingCostsInput) {
  const ends = [...issue(["start"], monthIssue(start)), ...issue(["end"], monthIssue(end))];
  if (ends.length) return { issues: ends, period: null };
  if (Number(end) < Number(start)) return { issues: issue(["end"], "order"), period: null };
  return { issues: [], period: { start: Number(start), end: Number(end) } };
}

/** Each end is required with the other; then `order`, then `outside` the valid period. */
function interruptionIssues(interruption: BorrowingCostsInterruption | null, period: Period) {
  if (!interruption) return [];
  const ends = (["from", "to"] as const).flatMap((end) =>
    issue(["interruption", end], monthIssue(interruption[end])),
  );
  if (ends.length) return ends;
  if (Number(interruption.from) > Number(interruption.to))
    return issue(["interruption", "to"], "order");
  return (["from", "to"] as const).flatMap((end) =>
    issue(["interruption", end], outside(period, interruption[end])),
  );
}

/** The three fields, then `idle_rate` when a borrowing's monthly yield × 12 exceeds its rate. */
function specificIssues(specific: BorrowingCostsSpecific) {
  const fields = [
    ...issue(["specific", "principal"], amountIssue(specific.principal)),
    ...issue(["specific", "rate"], percentIssue(specific.rate)),
    ...issue(["specific", "idleYield"], percentIssue(specific.idleYield)),
  ];
  if (fields.length || hundredths(specific.principal) === 0n) return fields;
  const tooHigh = hundredths(specific.idleYield) * 12n > hundredths(specific.rate);
  return issue(["specific", "idleYield"], tooHigh ? "idle_rate" : undefined);
}

const generalIssues = (rows: readonly BorrowingCostsGeneralRow[]) =>
  rows.flatMap((row, index) => [
    ...issue(["general", index, "principal"], amountIssue(row.principal, true)),
    ...issue(["general", index, "rate"], percentIssue(row.rate)),
  ]);

const expenditureIssues = (rows: readonly BorrowingCostsExpenditure[], period: Period) =>
  rows.flatMap((row, index) => [
    ...issue(["expenditures", index, "month"], monthIssue(row.month) ?? outside(period, row.month)),
    ...issue(["expenditures", index, "amount"], amountIssue(row.amount, true)),
  ]);

/** Every field's problem, in the order of the form; the row counts are the schema's. */
export function borrowingCostsFieldIssues(input: BorrowingCostsInput): BorrowingCostsIssue[] {
  const { issues, period } = periodIssues(input);
  return [
    ...issues,
    ...interruptionIssues(input.interruption, period),
    ...specificIssues(input.specific),
    ...generalIssues(input.general),
    ...expenditureIssues(input.expenditures, period),
  ];
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface BorrowingCostsFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly BorrowingCostsIssue[];
}
export type BorrowingCostsResult = BorrowingCostsFigures | BorrowingCostsFieldProblems;

/** The input as whole units; only for input without field issues. */
export function borrowingCostsUnits(input: BorrowingCostsInput): BorrowingCostsUnits {
  const { interruption, specific } = input;
  return {
    start: Number(input.start),
    end: Number(input.end),
    interruption: interruption && {
      from: Number(interruption.from),
      to: Number(interruption.to),
      abnormal: interruption.abnormal,
    },
    specific: {
      principal: hundredths(specific.principal),
      rate: hundredths(specific.rate),
      idleYield: hundredths(specific.idleYield),
    },
    general: input.general.map((row) => ({
      principal: hundredths(row.principal),
      rate: hundredths(row.rate),
    })),
    expenditures: input.expenditures.map((row) => ({
      month: Number(row.month),
      amount: hundredths(row.amount),
    })),
  };
}

/** FA-25's figures and claims, or the field problems. */
export function calculateBorrowingCosts(input: BorrowingCostsInput): BorrowingCostsResult {
  const issues = borrowingCostsFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return borrowingCostsFigures(borrowingCostsUnits(input));
}

export type { BorrowingCostsFigures, BorrowingCostsUnits } from "./borrowing-costs-calc.ts";
export {
  borrowingCostsClaimText,
  type ClaimFigures,
  type ClaimLanguage,
} from "./borrowing-costs-claim-text.ts";
export {
  type BorrowingCostsClaims,
  borrowingCostsClaimValues,
} from "./borrowing-costs-claims.ts";

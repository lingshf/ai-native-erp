import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";
import {
  HUNDRED_PERCENT,
  type ProvisionEstimateUnits,
  type ProvisionFigures,
  type ProvisionTie,
  type ProvisionUnits,
  provisionFigures,
} from "./provisions-calc.ts";

// FAMA-48 (D1141): FA-24's provisions and contingent liabilities. A subpath export of its own
// (D814) holding the field rules and the pure calculation: the page calculates in the browser and
// the `provisions` interpret scope recomputes on the server with the same code. MA-15's amount
// rule (`jobCostingFieldIssue`, D1095) is called, never copied. The wire schema is
// provisions-schema.ts, the exact calculation -calc.ts and the claim gate -claims.ts. Outcome
// rows have no names: they are numbered 1 to 5.

export const MAX_OUTCOMES = 5;
export const provisionModes = ["single", "population", "range"] as const;
export type ProvisionMode = (typeof provisionModes)[number];
export type OutcomeMode = Exclude<ProvisionMode, "range">;

export interface ProvisionOutcomeInput {
  readonly amount: string;
  /** Percent, 0 to 100, at most two places; a mode's outcomes add up to exactly 100. */
  readonly probability: string;
}
/** Every mode's fields: percentages are 0 to 100 with at most two places, years 0 to 30. */
export interface ProvisionCommonInput {
  readonly likelihood: string;
  readonly years: string;
  readonly rate: string;
  readonly reimbursement: string;
  readonly reimbursementCertainty: string;
}
export interface ProvisionOutcomesInput extends ProvisionCommonInput {
  readonly mode: OutcomeMode;
  readonly outcomes: readonly ProvisionOutcomeInput[];
}
export interface ProvisionRangeInput extends ProvisionCommonInput {
  readonly mode: "range";
  readonly low: string;
  readonly high: string;
}
export type ProvisionInput = ProvisionOutcomesInput | ProvisionRangeInput;

export type ProvisionFieldCode =
  | "required"
  | "invalid"
  | "too_large"
  | "out_of_range"
  | "sum"
  | "order";
export type ProvisionCommonField = keyof ProvisionCommonInput;
/** `["outcomes"]` carries `sum`; `["high"]` carries `order`. */
export type ProvisionPath =
  | readonly [ProvisionCommonField | "low" | "high" | "outcomes"]
  | readonly ["outcomes", number, keyof ProvisionOutcomeInput];
export interface ProvisionIssue {
  readonly path: ProvisionPath;
  readonly code: ProvisionFieldCode;
}

type Code = ProvisionFieldCode | undefined;
const MAX_YEARS = 30n;
const WHOLE = /^\d+$/u;
const PERCENT = /^\d+(?:\.\d{1,2})?$/u;
const blank = (value: string) => value.trim() === "";

/** An amount of 0.00 to 999,999,999.99 by MA-15's rule. */
function amountIssue(value: string): Code {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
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

/** A whole number of years, 0 to 30. */
function yearsIssue(value: string): Code {
  if (blank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  return BigInt(value) > MAX_YEARS ? "out_of_range" : undefined;
}

const commonRules = {
  likelihood: percentIssue,
  years: yearsIssue,
  rate: percentIssue,
  reimbursement: amountIssue,
  reimbursementCertainty: percentIssue,
} as const satisfies Record<ProvisionCommonField, (value: string) => Code>;

const issue = (path: ProvisionPath, code: Code): ProvisionIssue[] => (code ? [{ path, code }] : []);

/** Each row's amount and probability, then `sum` once they are all valid and miss 100. */
function outcomeIssues(outcomes: readonly ProvisionOutcomeInput[]): ProvisionIssue[] {
  const cells = outcomes.flatMap((row, index) => [
    ...issue(["outcomes", index, "amount"], amountIssue(row.amount)),
    ...issue(["outcomes", index, "probability"], percentIssue(row.probability)),
  ]);
  const probabilitiesValid = !cells.some(({ path }) => path[2] === "probability");
  if (!probabilitiesValid) return cells;
  const total = outcomes.reduce((sum, row) => sum + hundredths(row.probability), 0n);
  return [...cells, ...issue(["outcomes"], total === HUNDRED_PERCENT ? undefined : "sum")];
}

/** Both bounds, then `order` on the upper bound once both are valid and low is above high. */
function rangeIssues({ low, high }: ProvisionRangeInput): ProvisionIssue[] {
  const bounds = [...issue(["low"], amountIssue(low)), ...issue(["high"], amountIssue(high))];
  if (bounds.length) return bounds;
  return issue(["high"], hundredths(low) > hundredths(high) ? "order" : undefined);
}

/** Every field's problem, in the order of the form; the row count is the schema's. */
export function provisionFieldIssues(input: ProvisionInput): ProvisionIssue[] {
  const estimate = input.mode === "range" ? rangeIssues(input) : outcomeIssues(input.outcomes);
  const common = (Object.keys(commonRules) as ProvisionCommonField[]).flatMap((field) =>
    issue([field], commonRules[field](input[field])),
  );
  return [...estimate, ...common];
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface ProvisionFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly ProvisionIssue[];
}
export type ProvisionResult = ProvisionFigures | ProvisionTie | ProvisionFieldProblems;

/** The estimate's input in cents and hundredths of a percent. */
function estimateUnits(input: ProvisionInput): ProvisionEstimateUnits {
  if (input.mode === "range")
    return { mode: "range", low: hundredths(input.low), high: hundredths(input.high) };
  const outcomes = input.outcomes.map((row) => ({
    amount: hundredths(row.amount),
    probability: hundredths(row.probability),
  }));
  return { mode: input.mode, outcomes };
}

/** The input as whole units; only for input without field issues. */
export function provisionUnits(input: ProvisionInput): ProvisionUnits {
  return {
    estimate: estimateUnits(input),
    likelihood: hundredths(input.likelihood),
    years: Number(input.years),
    rate: hundredths(input.rate),
    reimbursement: hundredths(input.reimbursement),
    reimbursementCertainty: hundredths(input.reimbursementCertainty),
  };
}

/** FA-24's figures, a tie of the most likely outcome, or the field problems. */
export function calculateProvision(input: ProvisionInput): ProvisionResult {
  const issues = provisionFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return provisionFigures(provisionUnits(input));
}

export {
  classification,
  type ProvisionBasis,
  type ProvisionClassification,
  type ProvisionFigures,
  type ProvisionTie,
  presentValue,
} from "./provisions-calc.ts";
export {
  type ProvisionClaims,
  percentText,
  provisionsClaims,
} from "./provisions-claims.ts";

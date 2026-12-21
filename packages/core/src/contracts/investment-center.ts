import { z } from "zod";
import {
  investmentCenterFigures,
  type InvestmentCenterFigures,
} from "./investment-center-figures.ts";

// FAMA-26 (D1007): an investment centre judged by ROI and by residual income (MA-13). A subpath
// export of its own (D814) holding the input rules and the pure calculation: the page calculates in
// the browser and the `investmentCenter` interpret scope recomputes on the server with this code.
export interface InvestmentCenterInputs {
  readonly sales: string;
  /** Signed: a centre may make a loss. */
  readonly operatingIncome: string;
  readonly averageAssets: string;
  /** Percent, 0–100. */
  readonly requiredRate: string;
  /** "" when there is no project; otherwise both project fields hold a value. */
  readonly projectInvestment: string;
  /** Signed; "" when there is no project. */
  readonly projectIncome: string;
}
export type InvestmentCenterField = keyof InvestmentCenterInputs;
export const investmentCenterFields = [
  "sales",
  "operatingIncome",
  "averageAssets",
  "requiredRate",
  "projectInvestment",
  "projectIncome",
] as const satisfies readonly InvestmentCenterField[];
export const investmentCenterProjectFields = [
  "projectInvestment",
  "projectIncome",
] as const satisfies readonly InvestmentCenterField[];

/** A field's pattern, its upper limit (of the size, as text), and what it allows besides. */
interface NumberRule {
  readonly limit: string;
  /** May be negative (operating income, project income). */
  readonly signed: boolean;
  /** 0 is allowed (the rate); otherwise a positive field must be above 0. */
  readonly zero: boolean;
  /** May be left empty (the two project fields). */
  readonly optional: boolean;
}
const MAX_AMOUNT = "1000000000000";
const amount = (signed: boolean, optional = false): NumberRule => ({
  limit: MAX_AMOUNT,
  signed,
  zero: signed,
  optional,
});
const rules: Readonly<Record<InvestmentCenterField, NumberRule>> = {
  sales: amount(false),
  operatingIncome: amount(true),
  averageAssets: amount(false),
  requiredRate: { limit: "100", signed: false, zero: true, optional: false },
  projectInvestment: amount(false, true),
  projectIncome: amount(true, true),
};
/** Whether a field may be negative, by its rule (D1303, for the phone keyboard). */
export const isInvestmentCenterSignedField = (field: InvestmentCenterField) => rules[field].signed;
const PATTERN = /^-?(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;

/** A field's upper limit as text, for the page's "too large" message. */
export const investmentCenterLimit = (field: InvestmentCenterField) => rules[field].limit;

/** Compared as text, never through Number (D911 ①); the pattern refuses longer integer parts. */
function exceeds(size: string, limit: string): boolean {
  const [integer = "", fraction = ""] = size.split(".");
  if (integer.length !== limit.length) return integer.length > limit.length;
  return integer > limit || (integer === limit && /[1-9]/u.test(fraction));
}

export type InvestmentCenterFieldCode = "invalid_decimal" | "too_large" | "too_small";
export type InvestmentCenterIssueCode = InvestmentCenterFieldCode | "project_incomplete";
export interface InvestmentCenterIssue {
  /** Absent for `project_incomplete`, which concerns both project fields. */
  readonly field?: InvestmentCenterField;
  readonly code: InvestmentCenterIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range (D900). */
export function investmentCenterFieldIssue(
  field: InvestmentCenterField,
  value: unknown,
): InvestmentCenterFieldCode | undefined {
  const rule = rules[field];
  if (rule.optional && value === "") return undefined;
  if (typeof value !== "string" || !PATTERN.test(value)) return "invalid_decimal";
  const negative = value.startsWith("-");
  if (negative && !rule.signed) return "too_small";
  if (exceeds(negative ? value.slice(1) : value, rule.limit))
    return negative ? "too_small" : "too_large";
  return !rule.zero && !/[1-9]/u.test(value) ? "too_small" : undefined;
}

/** Every field's problem, in the order of the form. */
export function investmentCenterFieldIssues(
  inputs: InvestmentCenterInputs,
): InvestmentCenterIssue[] {
  return investmentCenterFields.flatMap((field): InvestmentCenterIssue[] => {
    const code = investmentCenterFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

/** The field problems, then the whole-set rule: both project fields or neither. Core only. */
export function investmentCenterIssues(inputs: InvestmentCenterInputs): InvestmentCenterIssue[] {
  const issues = investmentCenterFieldIssues(inputs);
  const incomplete = (inputs.projectInvestment === "") !== (inputs.projectIncome === "");
  return incomplete ? [...issues, { code: "project_incomplete" }] : issues;
}

const text = z.string().max(40);
/** Exactly these six fields, each by the rule above. A `result` sent along is an unknown key. */
export const investmentCenterInputSchema = z
  .strictObject({
    sales: text,
    operatingIncome: text,
    averageAssets: text,
    requiredRate: text,
    projectInvestment: text,
    projectIncome: text,
  })
  .superRefine((inputs, context) => {
    for (const { field = "", code } of investmentCenterFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

export type InvestmentCenterResult =
  | InvestmentCenterFigures
  | { readonly status: "invalid"; readonly issues: readonly InvestmentCenterIssue[] };

/** MA-13's figures and the two decisions, or the problems. */
export function calculateInvestmentCenter(inputs: InvestmentCenterInputs): InvestmentCenterResult {
  const issues = investmentCenterIssues(inputs);
  return issues.length ? { status: "invalid", issues } : investmentCenterFigures(inputs);
}

export { exactInvestmentCenter, investmentCenterClaims } from "./investment-center-figures.ts";
export type {
  ExactInvestmentCenter,
  InvestmentCenterClaims,
  InvestmentCenterDecision,
  InvestmentCenterFigures,
  Ratio,
} from "./investment-center-figures.ts";

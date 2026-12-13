import {
  type GovernmentGrantFigures,
  type GovernmentGrantUnits,
  governmentGrantFigures,
} from "./government-grant-calc.ts";
import { fixed } from "./exact-decimal.ts";
import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";

// FAMA-52 (D1173): FA-26's asset-related government grant, the gross and the net method year by
// year. A subpath export of its own (D814) holding the field rules and the pure calculation: the
// page calculates in the browser and the `governmentGrant` interpret scope recomputes on the
// server with the same code. MA-15's amount rule (`jobCostingFieldIssue`, D1095) is called, never
// copied. The wire schema is government-grant-schema.ts, the exact calculation -calc.ts and the
// claim gate -claims.ts.

export const MIN_LIFE = 1n;
export const MAX_LIFE = 50n;

/** Cost C, residual value R and grant G in yuan with two places; the useful life n in years. */
export interface GovernmentGrantInput {
  readonly cost: string;
  readonly residual: string;
  readonly life: string;
  readonly grant: string;
}
export type GovernmentGrantField = keyof GovernmentGrantInput;

export type GovernmentGrantFieldCode = "required" | "invalid" | "out_of_range" | "grant_exceeds";
export interface GovernmentGrantIssue {
  readonly path: readonly [GovernmentGrantField];
  readonly code: GovernmentGrantFieldCode;
}

type Code = GovernmentGrantFieldCode | undefined;
/** No sign and no leading zero, so every valid life is also short enough for the wire. */
const LIFE = /^(?:0|[1-9]\d{0,11})$/u;
const blank = (value: string) => value.trim() === "";

/** An amount up to 999,999,999.99 by MA-15's rule, from 0.00 or (positive) from 0.01. */
function amountIssue(value: string, positive: boolean): Code {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue(positive ? "budgetedLabourHours" : "budgetedOverhead", value);
  if (code === "invalid_decimal") return "invalid";
  return code ? "out_of_range" : undefined;
}

/** A whole number of years, 1 to 50. */
function lifeIssue(value: string): Code {
  if (blank(value)) return "required";
  if (!LIFE.test(value)) return "invalid";
  const years = BigInt(value);
  return years < MIN_LIFE || years > MAX_LIFE ? "out_of_range" : undefined;
}

/** R from 0.00, and below C once C itself is valid. */
function residualIssue({ cost, residual }: GovernmentGrantInput, costValid: boolean): Code {
  const code = amountIssue(residual, false);
  if (code || !costValid) return code;
  return hundredths(residual) >= hundredths(cost) ? "out_of_range" : undefined;
}

const issue = (field: GovernmentGrantField, code: Code): GovernmentGrantIssue[] =>
  code ? [{ path: [field], code }] : [];

/** Every field's problem in the form's order; `grant_exceeds` only once all four are valid. */
export function governmentGrantFieldIssues(input: GovernmentGrantInput): GovernmentGrantIssue[] {
  const cost = amountIssue(input.cost, true);
  const issues = [
    ...issue("cost", cost),
    ...issue("residual", residualIssue(input, cost === undefined)),
    ...issue("life", lifeIssue(input.life)),
    ...issue("grant", amountIssue(input.grant, true)),
  ];
  if (issues.length) return issues;
  const depreciable = hundredths(input.cost) - hundredths(input.residual);
  return hundredths(input.grant) > depreciable ? issue("grant", "grant_exceeds") : [];
}

/** The input as whole cents and years; only for input without field issues. */
export function governmentGrantUnits(input: GovernmentGrantInput): GovernmentGrantUnits {
  return {
    cost: hundredths(input.cost),
    residual: hundredths(input.residual),
    life: BigInt(input.life),
    grant: hundredths(input.grant),
  };
}

/** R to the cent as the claims quote it ("0" reads 0.00); only for a valid residual value. */
export const governmentGrantResidual = (input: GovernmentGrantInput) =>
  fixed(hundredths(input.residual), 2);

/** Some field is empty, malformed, out of range or the grant too large; nothing is shown. */
export interface GovernmentGrantFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly GovernmentGrantIssue[];
}
export type GovernmentGrantResult = GovernmentGrantFigures | GovernmentGrantFieldProblems;

/** FA-26's schedule, totals and claims, or the field problems. */
export function calculateGovernmentGrant(input: GovernmentGrantInput): GovernmentGrantResult {
  const issues = governmentGrantFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return governmentGrantFigures(governmentGrantUnits(input));
}

export type {
  GovernmentGrantAmounts,
  GovernmentGrantFigures,
  GovernmentGrantUnits,
  GovernmentGrantYear,
} from "./government-grant-calc.ts";
export {
  type ClaimFigures,
  type ClaimLanguage,
  governmentGrantClaimText,
} from "./government-grant-claim-text.ts";
export { hundredths } from "./job-costing-field-rule.ts";
export {
  type GovernmentGrantClaims,
  governmentGrantClaimValues,
} from "./government-grant-claims.ts";

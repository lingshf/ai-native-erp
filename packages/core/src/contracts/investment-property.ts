import {
  type InvestmentPropertyFigures,
  type InvestmentPropertyUnits,
  investmentPropertyFigures,
} from "./investment-property-calc.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-54 (D1183): FA-27's investment property under the cost model and the fair value model,
// year by year (China's ASBE 3). A subpath export of its own (D814) holding the field rules and
// the pure calculation: the page calculates in the browser and the `investmentProperty` interpret
// scope recomputes on the server with the same code. The wire schema is
// investment-property-schema.ts, the exact calculation -calc.ts and the claim gate -claims.ts.

export const MAX_LIFE = 50n;
export const MAX_YEARS = 10;

/** The wire input: C, R and each year-end fair value in yuan, the life n in years (D1183 ④). */
export interface InvestmentPropertyInput {
  readonly cost: string;
  readonly residual: string;
  readonly life: string;
  readonly fairValues: readonly string[];
}
/** The page's form: the wire input plus the compared years m as typed. */
export interface InvestmentPropertyForm extends InvestmentPropertyInput {
  readonly years: string;
}
export type InvestmentPropertyField = "cost" | "residual" | "life" | "years";

export type InvestmentPropertyFieldCode =
  | "required"
  | "invalid"
  | "out_of_range"
  | "years_exceed_life";
export type InvestmentPropertyIssuePath =
  | readonly [InvestmentPropertyField]
  | readonly ["fairValues", number];
export interface InvestmentPropertyIssue {
  readonly path: InvestmentPropertyIssuePath;
  readonly code: InvestmentPropertyFieldCode;
}

type Code = InvestmentPropertyFieldCode | undefined;
/** Leading zeros are accepted (D1183 ④); the caps keep every valid text within 20 characters. */
const AMOUNT = /^-?\d{1,16}(?:\.\d{1,2})?$/u;
const WHOLE = /^-?\d{1,12}$/u;
const AMOUNT_MAX = 99_999_999_999n;
const blank = (value: string) => value.trim() === "";

/** An amount up to 999,999,999.99, from `min` cents. */
function amountIssue(value: string, min: bigint): Code {
  if (blank(value)) return "required";
  if (!AMOUNT.test(value)) return "invalid";
  const cents = hundredths(value);
  return cents < min || cents > AMOUNT_MAX ? "out_of_range" : undefined;
}

/** A whole number from `min` to `max`. */
function wholeIssue(value: string, min: bigint, max: bigint): Code {
  if (blank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  const whole = BigInt(value);
  return whole < min || whole > max ? "out_of_range" : undefined;
}

/** R from 0.00, and below C once C itself is valid. */
function residualIssue({ cost, residual }: InvestmentPropertyForm, costValid: boolean): Code {
  const code = amountIssue(residual, 0n);
  if (code || !costValid) return code;
  return hundredths(residual) >= hundredths(cost) ? "out_of_range" : undefined;
}

/** m from 1 to 10, and at most n once both are valid. */
function yearsIssue({ life, years }: InvestmentPropertyForm, lifeValid: boolean): Code {
  const code = wholeIssue(years, 1n, BigInt(MAX_YEARS));
  if (code || !lifeValid) return code;
  return BigInt(years) > BigInt(life) ? "years_exceed_life" : undefined;
}

const issue = (field: InvestmentPropertyField, code: Code): InvestmentPropertyIssue[] =>
  code ? [{ path: [field], code }] : [];

/** Every field's problem in the form's order: C, R, n, m, then each fair value. */
export function investmentPropertyFieldIssues(
  form: InvestmentPropertyForm,
): InvestmentPropertyIssue[] {
  const cost = amountIssue(form.cost, 1n);
  const life = wholeIssue(form.life, 1n, MAX_LIFE);
  return [
    ...issue("cost", cost),
    ...issue("residual", residualIssue(form, cost === undefined)),
    ...issue("life", life),
    ...issue("years", yearsIssue(form, life === undefined)),
    ...form.fairValues.flatMap((value, at): InvestmentPropertyIssue[] => {
      const code = amountIssue(value, 0n);
      return code ? [{ path: ["fairValues", at], code }] : [];
    }),
  ];
}

/** The wire input as a form: m is the number of fair values sent. */
export const investmentPropertyForm = (input: InvestmentPropertyInput): InvestmentPropertyForm => ({
  ...input,
  years: String(input.fairValues.length),
});

/** The wire input of a form: exactly the four keys, nothing of the page's state. */
export const investmentPropertyInput = (form: InvestmentPropertyForm): InvestmentPropertyInput => ({
  cost: form.cost,
  residual: form.residual,
  life: form.life,
  fairValues: [...form.fairValues],
});

/** The input as whole cents and years; only for a form without field issues. */
export function investmentPropertyUnits(form: InvestmentPropertyForm): InvestmentPropertyUnits {
  return {
    cost: hundredths(form.cost),
    residual: hundredths(form.residual),
    life: BigInt(form.life),
    fairValues: form.fairValues.map(hundredths),
  };
}

/** Some field is empty, malformed or out of range, or m exceeds n; nothing is shown. */
export interface InvestmentPropertyFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly InvestmentPropertyIssue[];
}
export type InvestmentPropertyResult = InvestmentPropertyFigures | InvestmentPropertyFieldProblems;

/** FA-27's schedule, totals, end and claims, or the field problems. */
export function calculateInvestmentProperty(
  form: InvestmentPropertyForm,
): InvestmentPropertyResult {
  const issues = investmentPropertyFieldIssues(form);
  if (issues.length) return { status: "fieldIssues", issues };
  return investmentPropertyFigures(investmentPropertyUnits(form));
}

export type {
  InvestmentPropertyEnd,
  InvestmentPropertyFigures,
  InvestmentPropertyTotals,
  InvestmentPropertyUnits,
  InvestmentPropertyYear,
} from "./investment-property-calc.ts";
export {
  type ClaimFigures,
  type ClaimLanguage,
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyModeNote,
} from "./investment-property-claim-text.ts";
export { hundredths } from "./job-costing-field-rule.ts";
export {
  type InvestmentPropertyClaims,
  investmentPropertyClaimValues,
} from "./investment-property-claims.ts";

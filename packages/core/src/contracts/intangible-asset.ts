import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";
import {
  type IntangibleAssetBasis,
  type IntangibleAssetFigures,
  intangibleAssetShown,
} from "./intangible-asset-calc.ts";

// FAMA-43 (D1129): FA-22's research and development spending and intangible asset amortisation.
// A subpath export of its own (D814) holding the field rules and the pure calculation: the page
// calculates in the browser and the `intangibleAsset` interpret scope recomputes on the server
// with the same code. MA-15's amount rule (`jobCostingFieldIssue`, D1095) is called, never
// copied. The wire schema is intangible-asset-schema.ts and the calculation -calc.ts. The
// project's name is the page's own and never reaches this module.

export const MAX_LIFE_YEARS = 50;

/** The year-end impairment test, present only while it is ticked. */
export interface IntangibleImpairmentInput {
  readonly year: string;
  readonly recoverable: string;
}
/** Every field as typed; amounts have at most two places, years and months are whole numbers. */
export interface IntangibleAssetInput {
  readonly research: string;
  readonly developmentExpensed: string;
  readonly developmentCapitalised: string;
  readonly lifeYears: string;
  readonly startMonth: string;
  readonly impairment: IntangibleImpairmentInput | null;
}

export type IntangibleAssetField =
  | "research"
  | "developmentExpensed"
  | "developmentCapitalised"
  | "lifeYears"
  | "startMonth"
  | "impairment"
  | "impairmentYear"
  | "recoverable";
export type IntangibleAssetFieldCode =
  | "required"
  | "invalid_decimal"
  | "too_small"
  | "too_large"
  | "out_of_range"
  | "impairment_year_out_of_range"
  | "impairment_without_asset";
export interface IntangibleAssetIssue {
  readonly field: IntangibleAssetField;
  readonly code: IntangibleAssetFieldCode;
}

const amountFields = ["research", "developmentExpensed", "developmentCapitalised"] as const;
const WHOLE = /^\d{1,3}$/u;

/** An amount, 0.00 to 999,999,999.99, by MA-15's rule; empty is "required". */
function amountIssue(value: string): IntangibleAssetFieldCode | undefined {
  if (value.trim() === "") return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  return code as IntangibleAssetFieldCode | undefined;
}

/** A whole number from 1 to `max`; anything else (a fraction, text, 0) is out of range. */
function wholeIssue(value: string, max: number): IntangibleAssetFieldCode | undefined {
  if (value.trim() === "") return "required";
  const number = WHOLE.test(value) ? Number(value) : 0;
  return number >= 1 && number <= max ? undefined : "out_of_range";
}

/** The test's own fields: its year against the useful life (when that is valid), its amount. */
function impairmentIssues(input: IntangibleAssetInput, found: readonly IntangibleAssetIssue[]) {
  const test = input.impairment;
  if (!test) return [];
  const issues: IntangibleAssetIssue[] = [];
  const capitalisedValid = !found.some(({ field }) => field === "developmentCapitalised");
  if (capitalisedValid && hundredths(input.developmentCapitalised) === 0n)
    issues.push({ field: "impairment", code: "impairment_without_asset" });
  const lifeValid = !found.some(({ field }) => field === "lifeYears");
  const yearCode = wholeIssue(test.year, lifeValid ? Number(input.lifeYears) : MAX_LIFE_YEARS);
  if (yearCode)
    issues.push({
      field: "impairmentYear",
      code: yearCode === "out_of_range" && lifeValid ? "impairment_year_out_of_range" : yearCode,
    });
  const recoverable = amountIssue(test.recoverable);
  if (recoverable) issues.push({ field: "recoverable", code: recoverable });
  return issues;
}

/** Every field's problem, in the order of the form; an unticked test is not checked. */
export function intangibleAssetFieldIssues(input: IntangibleAssetInput): IntangibleAssetIssue[] {
  const found: IntangibleAssetIssue[] = [];
  for (const field of amountFields) {
    const code = amountIssue(input[field]);
    if (code) found.push({ field, code });
  }
  const life = wholeIssue(input.lifeYears, MAX_LIFE_YEARS);
  if (life) found.push({ field: "lifeYears", code: life });
  const month = wholeIssue(input.startMonth, 12);
  if (month) found.push({ field: "startMonth", code: month });
  return [...found, ...impairmentIssues(input, found)];
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface IntangibleAssetFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly IntangibleAssetIssue[];
}
export type IntangibleAssetResult = IntangibleAssetFigures | IntangibleAssetFieldProblems;

/** The input as cents and whole numbers; only for input without field issues. */
export function intangibleAssetBasis(input: IntangibleAssetInput): IntangibleAssetBasis {
  const test = input.impairment;
  return {
    research: hundredths(input.research),
    developmentExpensed: hundredths(input.developmentExpensed),
    developmentCapitalised: hundredths(input.developmentCapitalised),
    lifeYears: Number(input.lifeYears),
    startMonth: Number(input.startMonth),
    impairment: test && { year: Number(test.year), recoverable: hundredths(test.recoverable) },
  };
}

/** FA-22's spending split, amortisation table and impairment. */
export function calculateIntangibleAsset(input: IntangibleAssetInput): IntangibleAssetResult {
  const issues = intangibleAssetFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return intangibleAssetShown(intangibleAssetBasis(input));
}

export interface IntangibleAssetClaims {
  readonly assetRecognised: boolean;
  readonly tested: boolean;
  readonly impaired: boolean;
}

/**
 * AUDIT-03 (D1145): whether FA-22 may say an asset is formed and that it is impaired, in cents.
 * The page, the ✦ answer and the scope's claims instruction all read them:
 * - `assetRecognised` (`capitalised` is not 0) → `intangible.asset` or `intangible.noAsset` and
 *   the schedule, the ✦ asset sentence and year 1's amortisation clause;
 * - `tested` (the test is ticked) → the impairment section and the ✦ impairment sentence at all;
 *   untested, nothing is said about impairment;
 * - `impaired` (a test with a `loss` that is not 0) → `intangible.loss` or `intangible.noLoss`,
 *   and the ✦ impairment sentence.
 */
export function intangibleAssetClaims(
  result: Pick<IntangibleAssetFigures, "capitalised" | "impairment">,
): IntangibleAssetClaims {
  const { capitalised, impairment } = result;
  return {
    assetRecognised: hundredths(capitalised) !== 0n,
    tested: impairment !== null,
    impaired: impairment !== null && hundredths(impairment.loss) !== 0n,
  };
}

export {
  type IntangibleAssetBasis,
  type IntangibleAssetFigures,
  type IntangibleImpairmentFigures,
  type IntangibleYearFigures,
  intangibleAssetShown,
} from "./intangible-asset-calc.ts";

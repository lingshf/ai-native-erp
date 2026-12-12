import { type HighLowFigures, type HighLowUnits, highLowFigures } from "./high-low-calc.ts";
import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";

// FAMA-51 (D1166): MA-21's high-low method. A subpath export of its own (D814) holding the field
// rules, the `tie` rule and the pure calculation: the page calculates in the browser and the
// `highLow` interpret scope recomputes on the server with the same code. MA-15's amount rule
// (`jobCostingFieldIssue`, D1095) is called, never copied. The wire schema is high-low-schema.ts,
// the exact calculation -calc.ts and the claim gate -claims.ts. Rows have no names: they are
// numbered from 1.

export const MIN_ROWS = 2;
export const MAX_ROWS = 12;

/** One period: its activity x (a whole number) and its total cost y (yuan, two places). */
export interface HighLowRow {
  readonly activity: string;
  readonly cost: string;
}
/** The periods and the forecast activity x0, null when none is entered. */
export interface HighLowInput {
  readonly rows: readonly HighLowRow[];
  readonly forecast: string | null;
}

export type HighLowFieldCode = "required" | "invalid" | "out_of_range";
export type HighLowPath = readonly ["rows", number, keyof HighLowRow] | readonly ["forecast"];
export interface HighLowIssue {
  readonly path: HighLowPath;
  readonly code: HighLowFieldCode;
}

type Code = HighLowFieldCode | undefined;
const WHOLE = /^\d+$/u;
const MAX_ACTIVITY = 999_999_999n;
const blank = (value: string) => value.trim() === "";

/** A whole number of units, 0 to 999,999,999. */
function activityIssue(value: string): Code {
  if (blank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  return BigInt(value) > MAX_ACTIVITY ? "out_of_range" : undefined;
}

/** An amount of 0.00 to 999,999,999.99 by MA-15's rule. */
function costIssue(value: string): Code {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  if (code === "invalid_decimal") return "invalid";
  return code ? "out_of_range" : undefined;
}

/** No forecast is no issue; a blank one is sent as null, so blank text here is `invalid`. */
function forecastIssue(value: string | null): Code {
  if (value === null) return undefined;
  return blank(value) ? "invalid" : activityIssue(value);
}

const issue = (path: HighLowPath, code: Code): HighLowIssue[] => (code ? [{ path, code }] : []);

/** Every field's problem, in the order of the form; the row counts are the schema's. */
export function highLowFieldIssues(input: HighLowInput): HighLowIssue[] {
  return [
    ...input.rows.flatMap((row, index) => [
      ...issue(["rows", index, "activity"], activityIssue(row.activity)),
      ...issue(["rows", index, "cost"], costIssue(row.cost)),
    ]),
    ...issue(["forecast"], forecastIssue(input.forecast)),
  ];
}

/** The input as whole units; only for input without field issues. */
export function highLowUnits(input: HighLowInput): HighLowUnits {
  return {
    rows: input.rows.map((row) => ({ activity: BigInt(row.activity), cost: hundredths(row.cost) })),
    forecast: input.forecast === null ? null : BigInt(input.forecast),
  };
}

/** The numbers (from 1) of the rows holding the highest and the lowest activity when shared. */
export interface HighLowTie {
  readonly status: "tie";
  /** Empty when the highest activity is unique; likewise `lowest`. */
  readonly highest: readonly number[];
  readonly lowest: readonly number[];
}

/** The rows sharing an extreme activity, or an empty list when only one row holds it. */
function rowsAt({ rows }: HighLowUnits, extreme: bigint) {
  const numbers = rows.flatMap((row, index) => (row.activity === extreme ? [index + 1] : []));
  return numbers.length > 1 ? numbers : [];
}

/** The `tie` rule, once every field is valid; undefined when both extremes are unique. */
export function highLowTie(units: HighLowUnits): HighLowTie | undefined {
  const activities = units.rows.map((row) => row.activity);
  const max = activities.reduce((a, b) => (b > a ? b : a));
  const min = activities.reduce((a, b) => (b < a ? b : a));
  const highest = rowsAt(units, max);
  const lowest = rowsAt(units, min);
  return highest.length || lowest.length ? { status: "tie", highest, lowest } : undefined;
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface HighLowFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly HighLowIssue[];
}
export type HighLowResult = HighLowFigures | HighLowTie | HighLowFieldProblems;

/** MA-21's figures and claims, the tied rows, or the field problems. */
export function calculateHighLow(input: HighLowInput): HighLowResult {
  const issues = highLowFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = highLowUnits(input);
  return highLowTie(units) ?? highLowFigures(units);
}

export type { HighLowFigures, HighLowPoint, HighLowUnits } from "./high-low-calc.ts";
export {
  type ClaimFigures,
  type ClaimLanguage,
  highLowClaimText,
} from "./high-low-claim-text.ts";
export { type HighLowClaims, highLowClaimValues, type SignClaim } from "./high-low-claims.ts";

import {
  type EconomicValueAddedFigures,
  type EconomicValueAddedUnits,
  economicValueAddedFigures,
} from "./economic-value-added-calc.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-57 (D1213): MA-24's economic value added. A subpath export of its own (D814) holding the
// field rules and the pure calculation: the page calculates in the browser and the
// `economicValueAdded` interpret scope recomputes on the server with the same code. The wire
// schema is economic-value-added-schema.ts, the exact calculation -calc.ts and the claim gate
// -claims.ts.

/** The eight inputs as typed, in Tab order; percentages are the percent itself (5.50 is 5.50%). */
export interface EconomicValueAddedInput {
  readonly netProfit: string;
  readonly interest: string;
  readonly rdAdjust: string;
  readonly taxRate: string;
  readonly equity: string;
  readonly debt: string;
  readonly construction: string;
  readonly costRate: string;
}
export type EconomicValueAddedField = keyof EconomicValueAddedInput;

export type EconomicValueAddedFieldCode =
  | "required"
  | "invalid"
  | "out_of_range"
  | "capital_not_positive";
export interface EconomicValueAddedIssue {
  readonly path: readonly [EconomicValueAddedField];
  readonly code: EconomicValueAddedFieldCode;
}

const MAX_AMOUNT = 9_999_999_999_999n;
/** Each field's range in cents or 0.01 percent, in Tab order (D1213 ①). */
export const economicValueAddedRanges: Readonly<
  Record<EconomicValueAddedField, readonly [bigint, bigint]>
> = {
  netProfit: [-MAX_AMOUNT, MAX_AMOUNT],
  interest: [0n, MAX_AMOUNT],
  rdAdjust: [0n, MAX_AMOUNT],
  taxRate: [0n, 5_000n],
  equity: [0n, MAX_AMOUNT],
  debt: [0n, MAX_AMOUNT],
  construction: [0n, MAX_AMOUNT],
  costRate: [0n, 3_000n],
};
export const economicValueAddedFields = Object.keys(
  economicValueAddedRanges,
) as EconomicValueAddedField[];

type Code = EconomicValueAddedFieldCode | undefined;
/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const ECONOMIC_VALUE_ADDED_MAX_TEXT = 20;
/** Leading zeros are accepted; a sign parses so that −1 reads as out of range. */
const DECIMAL = /^-?\d+(?:\.\d{1,2})?$/u;

/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const economicValueAddedText = (value: string) => value.trim();

/** One field on its own: required, at most 20 characters and two decimals, within its range. */
function fieldIssue(field: EconomicValueAddedField, value: string): Code {
  const text = economicValueAddedText(value);
  if (text === "") return "required";
  if (text.length > ECONOMIC_VALUE_ADDED_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const [low, high] = economicValueAddedRanges[field];
  const units = hundredths(text);
  return units < low || units > high ? "out_of_range" : undefined;
}

const capitalFields = ["equity", "debt", "construction"] as const;
const units = (input: EconomicValueAddedInput, field: EconomicValueAddedField) =>
  hundredths(economicValueAddedText(input[field]));

/** The only cross-field rule: E + D − C ≤ 0, judged only when all three are valid on their own. */
function capitalNotPositive(
  input: EconomicValueAddedInput,
  own: Map<EconomicValueAddedField, Code>,
): Code {
  if (capitalFields.some((field) => own.get(field))) return undefined;
  const capital = units(input, "equity") + units(input, "debt") - units(input, "construction");
  return capital <= 0n ? "capital_not_positive" : undefined;
}

/** Every field's problem in Tab order. */
export function economicValueAddedFieldIssues(
  input: EconomicValueAddedInput,
): EconomicValueAddedIssue[] {
  const own = new Map(
    economicValueAddedFields.map((field) => [field, fieldIssue(field, input[field])]),
  );
  const cross = capitalNotPositive(input, own);
  if (cross) own.set("construction", cross);
  return economicValueAddedFields.flatMap((field): EconomicValueAddedIssue[] => {
    const code = own.get(field);
    return code ? [{ path: [field], code }] : [];
  });
}

/** The input in cents and 0.01 percent; only for input without field issues. */
export function economicValueAddedUnits(input: EconomicValueAddedInput): EconomicValueAddedUnits {
  const entries = economicValueAddedFields.map((field) => [field, units(input, field)] as const);
  return Object.fromEntries(entries) as Record<EconomicValueAddedField, bigint>;
}

/** Some field is empty, malformed or out of range, or capital is not positive; nothing is shown. */
export interface EconomicValueAddedFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly EconomicValueAddedIssue[];
}
export type EconomicValueAddedResult = EconomicValueAddedFigures | EconomicValueAddedFieldProblems;

/** MA-24's figures and claims, or the field problems. */
export function calculateEconomicValueAdded(
  input: EconomicValueAddedInput,
): EconomicValueAddedResult {
  const issues = economicValueAddedFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return economicValueAddedFigures(economicValueAddedUnits(input));
}

export type {
  EconomicValueAddedFigures,
  EconomicValueAddedUnits,
} from "./economic-value-added-calc.ts";
export {
  type ClaimLanguage,
  type EconomicValueAddedClaimFigures,
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedPrinciple,
} from "./economic-value-added-claim-text.ts";
export {
  type EconomicValueAddedClaims,
  economicValueAddedClaimValues,
} from "./economic-value-added-claims.ts";
export { hundredths } from "./job-costing-field-rule.ts";

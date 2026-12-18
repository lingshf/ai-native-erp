import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-71 (D1285 ②): MA-30's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (MA-29's rules) with one range table;
// there is no whole-set rule. The term is a whole number of years: debt-investment.ts's INTEGER
// rejects leading zeros, while this page reads "05" as 5, so the term has its own WHOLE pattern.

const MAX_AMOUNT = 99_999_999_999n;
/** 100.00% in hundredths of a percent (basis points). */
const MAX_RATE = 10_000n;

/**
 * Each field's range in its units (amounts in cents, rates in basis points, the term in whole
 * years), in the page's Tab order.
 */
const ranges = {
  faceValue: [1n, MAX_AMOUNT],
  couponRate: [0n, MAX_RATE],
  discountRate: [0n, MAX_RATE],
  years: [1n, 30n],
  price: [1n, MAX_AMOUNT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type BondValuationField = keyof typeof ranges;
export const bondValuationFields = Object.keys(ranges) as BondValuationField[];
/** The inputs as sent: exactly the five keys, every value the typed text. */
export type BondValuationInput = Readonly<Record<BondValuationField, string>>;

export type BondValuationFieldCode = "required" | "invalid" | "out_of_range";
export interface BondValuationFieldIssue {
  readonly field: BondValuationField;
  readonly code: BondValuationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const BOND_VALUATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const bondValuationText = (value: string) => value.trim();

/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;
/** The term: whole years only, so "5.0" is invalid; "-0" reads as 0 and "05" as 5. */
const WHOLE = /^-?\d+$/u;

const isTerm = (field: BondValuationField) => field === "years";

/** A well-formed field's text in its units: whole years for the term, hundredths otherwise. */
function units(field: BondValuationField, text: string): bigint {
  return isTerm(field) ? BigInt(text) : hundredths(text);
}

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function bondValuationFieldIssue(
  field: BondValuationField,
  value: string | undefined,
): BondValuationFieldCode | undefined {
  const text = bondValuationText(value ?? "");
  if (text === "") return "required";
  const pattern = isTerm(field) ? WHOLE : NUMBER;
  if (text.length > BOND_VALUATION_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "8.0" and "08" are one rate, "05" and "5" one term. */
export const bondValuationFieldUnits = (field: BondValuationField, value: string) =>
  units(field, bondValuationText(value));

const unitsText = (field: BondValuationField, size: bigint) =>
  isTerm(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: the term as a whole number, the rest to two places. */
export const bondValuationFieldText = (field: BondValuationField, value: string) =>
  unitsText(field, bondValuationFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "999999999.99". */
export const bondValuationFieldRange = (field: BondValuationField) =>
  ranges[field].map((size) => unitsText(field, size)) as [string, string];

/** Every problem of the five fields, in Tab order. */
export function bondValuationFieldIssues(
  input: Partial<BondValuationInput>,
): BondValuationFieldIssue[] {
  return bondValuationFields.flatMap((field) => {
    const code = bondValuationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points, the term in years. */
export type BondValuationUnits = Readonly<Record<BondValuationField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function bondValuationUnits(input: BondValuationInput): BondValuationUnits {
  const entries = bondValuationFields.map((field) => [
    field,
    bondValuationFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as BondValuationUnits;
}

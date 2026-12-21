import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-78 (D1312 ②): MA-35's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-33's are.
// All five are decimals of at most two places, without a sign ("-0" is invalid). The whole-set
// rule (the risk-free rate below the up move) is the calculation's, in -calc.ts.

/** Each field's range in its units (prices in cents, moves and the rate in basis points). */
const ranges = {
  stockPrice: [1n, 999_999_999n],
  upMove: [1n, 100_000n],
  downMove: [1n, 9_999n],
  strikePrice: [1n, 999_999_999n],
  riskFreeRate: [0n, 10_000n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type OptionValuationField = keyof typeof ranges;
/** The five fields in Tab order. */
export const optionValuationFields = Object.keys(ranges) as OptionValuationField[];
/** The inputs as sent: exactly the five keys, every value the typed text. */
export type OptionValuationInput = Readonly<Record<OptionValuationField, string>>;

export type OptionValuationFieldCode = "required" | "invalid" | "out_of_range";
export interface OptionValuationFieldIssue {
  readonly field: OptionValuationField;
  readonly code: OptionValuationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const OPTION_VALUATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const optionValuationText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "62%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function optionValuationFieldIssue(
  field: OptionValuationField,
  value: string | undefined,
): OptionValuationFieldCode | undefined {
  const text = optionValuationText(value ?? "");
  if (text === "") return "required";
  if (text.length > OPTION_VALUATION_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "3.0", "03" and "3" are one rate. */
export const optionValuationFieldUnits = (_field: OptionValuationField, value: string) =>
  hundredths(optionValuationText(value));

/** A valid field as the page echoes it, to two places. */
export const optionValuationFieldText = (field: OptionValuationField, value: string) =>
  fixed(optionValuationFieldUnits(field, value), 2);

/** A field's bounds as the page states them, e.g. "0.01" and "9999999.99". */
export const optionValuationFieldRange = (field: OptionValuationField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the five fields, in Tab order. */
export function optionValuationFieldIssues(
  input: Partial<OptionValuationInput>,
): OptionValuationFieldIssue[] {
  return optionValuationFields.flatMap((field) => {
    const code = optionValuationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: prices in cents, moves and the rate in basis points. */
export type OptionValuationUnits = Readonly<Record<OptionValuationField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function optionValuationUnits(input: OptionValuationInput): OptionValuationUnits {
  const entries = optionValuationFields.map((field) => [
    field,
    optionValuationFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as OptionValuationUnits;
}

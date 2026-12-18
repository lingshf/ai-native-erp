import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-72 (D1290 ②): MA-31's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-30's are.
// Every field is an amount or a percentage to two places; none may be negative. The whole-set
// rule (the required return above the growth rate) is the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent (basis points). */
const MAX_RATE = 10_000n;

/** Each field's range in its units (amounts in cents, rates in basis points), in Tab order. */
const ranges = {
  dividend: [1n, 99_999_999n],
  growthRate: [0n, 5_000n],
  requiredReturn: [1n, MAX_RATE],
  price: [1n, 99_999_999_999n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type StockValuationField = keyof typeof ranges;
export const stockValuationFields = Object.keys(ranges) as StockValuationField[];
/** The inputs as sent: exactly the four keys, every value the typed text. */
export type StockValuationInput = Readonly<Record<StockValuationField, string>>;

export type StockValuationFieldCode = "required" | "invalid" | "out_of_range";
export interface StockValuationFieldIssue {
  readonly field: StockValuationField;
  readonly code: StockValuationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const STOCK_VALUATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const stockValuationText = (value: string) => value.trim();

/** A sign parses so that −0.01 reads as out of range and −0 as zero; "5%" is invalid. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function stockValuationFieldIssue(
  field: StockValuationField,
  value: string | undefined,
): StockValuationFieldCode | undefined {
  const text = stockValuationText(value ?? "");
  if (text === "") return "required";
  if (text.length > STOCK_VALUATION_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "5.0", "05" and "5" are one rate. */
export const stockValuationFieldUnits = (value: string) => hundredths(stockValuationText(value));

/** A valid field as the page echoes it, to two places. */
export const stockValuationFieldText = (value: string) => fixed(stockValuationFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "0.01" and "999999.99". */
export const stockValuationFieldRange = (field: StockValuationField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the four fields, in Tab order. */
export function stockValuationFieldIssues(
  input: Partial<StockValuationInput>,
): StockValuationFieldIssue[] {
  return stockValuationFields.flatMap((field) => {
    const code = stockValuationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points. */
export type StockValuationUnits = Readonly<Record<StockValuationField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function stockValuationUnits(input: StockValuationInput): StockValuationUnits {
  const entries = stockValuationFields.map((field) => [
    field,
    stockValuationFieldUnits(input[field]),
  ]);
  return Object.fromEntries(entries) as StockValuationUnits;
}

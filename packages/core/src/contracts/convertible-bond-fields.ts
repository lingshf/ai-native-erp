import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-85 (D1327 ②): MA-39's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-37's are.
// The four amounts and five percentages take up to two places; the term, the conversion ratio
// and the call year are whole numbers ("8.0" is invalid). None takes a sign ("-0" is invalid).
// The four whole-set rules are the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent, the unit of every percentage here. */
export const PERCENT_UNITS = 10_000n;
/** The longest term and the latest call year: the year table has at most 11 rows. */
export const MAX_YEARS = 10n;
const MAX_AMOUNT = 99_999_999n;

/** Each field's range: amounts in cents, percentages in 0.01%, the rest whole, in Tab order. */
const ranges = {
  faceValue: [1n, MAX_AMOUNT],
  issuePrice: [1n, MAX_AMOUNT],
  couponRate: [0n, 9_999n],
  term: [1n, MAX_YEARS],
  conversionRatio: [1n, 10_000n],
  sharePrice: [1n, MAX_AMOUNT],
  growthRate: [0n, 9_999n],
  callYear: [1n, MAX_YEARS],
  callPrice: [1n, MAX_AMOUNT],
  straightRate: [1n, 9_999n],
  taxRate: [0n, 9_999n],
  equityCost: [1n, 9_999n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type ConvertibleBondField = keyof typeof ranges;
/** The twelve fields in Tab order. */
export const convertibleBondFields = Object.keys(ranges) as ConvertibleBondField[];
/** The inputs as sent: exactly the twelve keys, every value the typed text. */
export type ConvertibleBondFinancingInput = Readonly<Record<ConvertibleBondField, string>>;

/** The four amounts, which the sentences and the page group by thousands. */
export const convertibleBondAmountFields = [
  "faceValue",
  "issuePrice",
  "sharePrice",
  "callPrice",
] as const satisfies readonly ConvertibleBondField[];

export type ConvertibleBondFieldCode = "required" | "invalid" | "out_of_range";
export interface ConvertibleBondFieldIssue {
  readonly field: ConvertibleBondField;
  readonly code: ConvertibleBondFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const CONVERTIBLE_BOND_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const convertibleBondText = (value: string) => value.trim();

/** Whether a field is a whole number, so it takes no decimal point and a numeric keyboard. */
export const convertibleBondFieldWhole = (field: ConvertibleBondField) =>
  field === "term" || field === "conversionRatio" || field === "callYear";

/** No sign: "-0", "10%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole, or hundredths (cents, or 0.01%). */
const units = (field: ConvertibleBondField, text: string) =>
  convertibleBondFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function convertibleBondFieldIssue(
  field: ConvertibleBondField,
  value: string | undefined,
): ConvertibleBondFieldCode | undefined {
  const text = convertibleBondText(value ?? "");
  if (text === "") return "required";
  const pattern = convertibleBondFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > CONVERTIBLE_BOND_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "10", "10.0" and "010" are one rate; "010" and "10" one term. */
export const convertibleBondFieldUnits = (field: ConvertibleBondField, value: string) =>
  units(field, convertibleBondText(value));

const shown = (field: ConvertibleBondField, size: bigint) =>
  convertibleBondFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: whole numbers as they are, the rest to two places. */
export const convertibleBondFieldText = (field: ConvertibleBondField, value: string) =>
  shown(field, convertibleBondFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "999999.99", or "1" and "10". */
export const convertibleBondFieldRange = (field: ConvertibleBondField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the twelve fields, in Tab order. */
export function convertibleBondFieldIssues(
  input: Partial<ConvertibleBondFinancingInput>,
): ConvertibleBondFieldIssue[] {
  return convertibleBondFields.flatMap((field) => {
    const code = convertibleBondFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, percentages in hundredths of a percent, the rest whole. */
export type ConvertibleBondUnits = Readonly<Record<ConvertibleBondField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function convertibleBondUnits(input: ConvertibleBondFinancingInput): ConvertibleBondUnits {
  const entries = convertibleBondFields.map((field) => [
    field,
    convertibleBondFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as ConvertibleBondUnits;
}

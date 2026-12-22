import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-81 (D1319 ②): MA-37's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-36's are.
// The three percentages take up to two places; the two day counts are whole numbers ("30.0" is
// invalid), as FA-38's periods. None takes a sign ("-0" is invalid). The whole-set rule (the
// credit period after the discount period) is the calculation's, in -calc.ts.

/** Each field's range: percentages in 0.01%, days whole, in Tab order. */
const ranges = {
  discountRate: [1n, 9_999n],
  discountDays: [0n, 365n],
  creditDays: [1n, 365n],
  loanRate: [1n, 10_000n],
  compensatingBalance: [0n, 9_999n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type ShortTermFinancingField = keyof typeof ranges;
/** The five fields in Tab order. */
export const shortTermFinancingFields = Object.keys(ranges) as ShortTermFinancingField[];
/** The inputs as sent: exactly the five keys, every value the typed text. */
export type ShortTermFinancingInput = Readonly<Record<ShortTermFinancingField, string>>;

export type ShortTermFinancingFieldCode = "required" | "invalid" | "out_of_range";
export interface ShortTermFinancingFieldIssue {
  readonly field: ShortTermFinancingField;
  readonly code: ShortTermFinancingFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SHORT_TERM_FINANCING_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const shortTermFinancingText = (value: string) => value.trim();

/** Whether a field counts whole days, so it takes no decimal point and a numeric keyboard. */
export const shortTermFinancingFieldWhole = (field: ShortTermFinancingField) =>
  field === "discountDays" || field === "creditDays";

/** No sign: "-0", "12%" and "1e3" are invalid; percentages take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole days, or hundredths of a percent. */
const units = (field: ShortTermFinancingField, text: string) =>
  shortTermFinancingFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function shortTermFinancingFieldIssue(
  field: ShortTermFinancingField,
  value: string | undefined,
): ShortTermFinancingFieldCode | undefined {
  const text = shortTermFinancingText(value ?? "");
  if (text === "") return "required";
  const pattern = shortTermFinancingFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > SHORT_TERM_FINANCING_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "12.0", "012" and "12" are one rate; "030" and "30" one period. */
export const shortTermFinancingFieldUnits = (field: ShortTermFinancingField, value: string) =>
  units(field, shortTermFinancingText(value));

const shown = (field: ShortTermFinancingField, size: bigint) =>
  shortTermFinancingFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: whole days, otherwise two places. */
export const shortTermFinancingFieldText = (field: ShortTermFinancingField, value: string) =>
  shown(field, shortTermFinancingFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "99.99", or "1" and "365". */
export const shortTermFinancingFieldRange = (field: ShortTermFinancingField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the five fields, in Tab order. */
export function shortTermFinancingFieldIssues(
  input: Partial<ShortTermFinancingInput>,
): ShortTermFinancingFieldIssue[] {
  return shortTermFinancingFields.flatMap((field) => {
    const code = shortTermFinancingFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: percentages in hundredths of a percent, days whole. */
export type ShortTermFinancingUnits = Readonly<Record<ShortTermFinancingField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function shortTermFinancingUnits(input: ShortTermFinancingInput): ShortTermFinancingUnits {
  const entries = shortTermFinancingFields.map((field) => [
    field,
    shortTermFinancingFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as ShortTermFinancingUnits;
}

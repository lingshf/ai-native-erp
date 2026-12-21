import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-75 (D1309 ②): FA-38's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-32's are.
// The two period counts are whole numbers ("5.0" is invalid); the rent, rate and residual take up
// to two places. All five are always required. The whole-set rule (the term no longer than the
// useful life) is the calculation's, in -calc.ts.

/** 999,999,999.99 in cents, FA-14's amount bound. */
const MAX_AMOUNT = 99_999_999_999n;

/** Each field's range in its units (amounts in cents, the rate in basis points), in Tab order. */
const ranges = {
  rent: [1n, MAX_AMOUNT],
  periods: [1n, 60n],
  ratePercent: [0n, 2_000n],
  unguaranteedResidual: [0n, MAX_AMOUNT],
  usefulLife: [1n, 100n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type LessorLeaseField = keyof typeof ranges;
export const lessorLeaseFields = Object.keys(ranges) as LessorLeaseField[];
/** The inputs as sent: exactly the five keys, every value the typed text. */
export type LessorLeaseInput = Readonly<Record<LessorLeaseField, string>>;

export type LessorLeaseFieldCode = "required" | "invalid" | "out_of_range";
export interface LessorLeaseFieldIssue {
  readonly field: LessorLeaseField;
  readonly code: LessorLeaseFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const LESSOR_LEASE_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const lessorLeaseText = (value: string) => value.trim();

/** Whether a field counts whole periods, so it takes no decimal point and a numeric keyboard. */
export const lessorLeaseFieldWhole = (field: LessorLeaseField) =>
  field === "periods" || field === "usefulLife";

/** A sign parses so that −0 reads as zero and a negative value as out of range; "6%" is invalid. */
const DECIMAL = /^-?\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^-?\d+$/u;

/** A well-formed field in its units: whole periods, or hundredths. */
const units = (field: LessorLeaseField, text: string) =>
  lessorLeaseFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function lessorLeaseFieldIssue(
  field: LessorLeaseField,
  value: string | undefined,
): LessorLeaseFieldCode | undefined {
  const text = lessorLeaseText(value ?? "");
  if (text === "") return "required";
  const pattern = lessorLeaseFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > LESSOR_LEASE_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "6.0", "06" and "6" are one rate; "05" and "5" one term. */
export const lessorLeaseFieldUnits = (field: LessorLeaseField, value: string) =>
  units(field, lessorLeaseText(value));

const shown = (field: LessorLeaseField, size: bigint) =>
  lessorLeaseFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: whole periods, otherwise two places. */
export const lessorLeaseFieldText = (field: LessorLeaseField, value: string) =>
  shown(field, lessorLeaseFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "999999999.99", or "1" and "60". */
export const lessorLeaseFieldRange = (field: LessorLeaseField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the five fields, in Tab order. */
export function lessorLeaseFieldIssues(input: Partial<LessorLeaseInput>): LessorLeaseFieldIssue[] {
  return lessorLeaseFields.flatMap((field) => {
    const code = lessorLeaseFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, the rate in basis points, the periods whole. */
export type LessorLeaseUnits = Readonly<Record<LessorLeaseField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function lessorLeaseUnits(input: LessorLeaseInput): LessorLeaseUnits {
  const entries = lessorLeaseFields.map((field) => [
    field,
    lessorLeaseFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as LessorLeaseUnits;
}

import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-67 (D1263): FA-35's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-34's rules); the materiality is a
// choice and must be exactly `yes` or `no`. There is no whole-set rule: every combination of
// valid fields can be calculated.

/** The five fields in the page's Tab order: the error, then the rates. */
export const errorCorrectionFields = [
  "material",
  "recordedExpense",
  "correctExpense",
  "taxRate",
  "reserveRate",
] as const;
export type ErrorCorrectionField = (typeof errorCorrectionFields)[number];
/** The inputs as sent: exactly the five keys, every value the typed or chosen text. */
export type ErrorCorrectionInput = Readonly<Record<ErrorCorrectionField, string>>;

/** The two answers to "is the error material". */
export const errorCorrectionMaterialities = ["yes", "no"] as const;
export type ErrorCorrectionMateriality = (typeof errorCorrectionMaterialities)[number];

export type ErrorCorrectionFieldCode = "required" | "invalid" | "out_of_range";
export interface ErrorCorrectionFieldIssue {
  readonly field: ErrorCorrectionField;
  readonly code: ErrorCorrectionFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const ERROR_CORRECTION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const errorCorrectionText = (value: string) => value.trim();

/** 999,999,999.99 in cents: the upper bound of both amounts. */
export const ERROR_CORRECTION_MAX_CENTS = 99_999_999_999n;
/** 100.00% in hundredths of a percent (basis points): the upper bound of both rates. */
export const ERROR_CORRECTION_MAX_RATE = 10_000n;
/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

type NumberField = Exclude<ErrorCorrectionField, "material">;
const upperBound = (field: NumberField) =>
  field === "taxRate" || field === "reserveRate"
    ? ERROR_CORRECTION_MAX_RATE
    : ERROR_CORRECTION_MAX_CENTS;

function materialityIssue(text: string): ErrorCorrectionFieldCode | undefined {
  if (text === "") return "required";
  return (errorCorrectionMaterialities as readonly string[]).includes(text) ? undefined : "invalid";
}

function numberIssue(field: NumberField, text: string): ErrorCorrectionFieldCode | undefined {
  if (text === "") return "required";
  if (text.length > ERROR_CORRECTION_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const units = hundredths(text);
  return units < 0n || units > upperBound(field) ? "out_of_range" : undefined;
}

/** One field on its own: required, well formed and within its range. */
export function errorCorrectionFieldIssue(
  field: ErrorCorrectionField,
  value: string | undefined,
): ErrorCorrectionFieldCode | undefined {
  if (field === "material") return materialityIssue(value ?? "");
  return numberIssue(field, errorCorrectionText(value ?? ""));
}

/** A valid number field in hundredths: "500000.0" and "0500000" are one value. */
export const errorCorrectionFieldUnits = (value: string) => hundredths(errorCorrectionText(value));

/** A valid field as the page echoes it: amounts and rates to two places, the materiality as chosen. */
export function errorCorrectionFieldText(field: ErrorCorrectionField, value: string) {
  return field === "material" ? value : fixed(errorCorrectionFieldUnits(value), 2);
}

/** Every problem of the five fields, in Tab order. */
export function errorCorrectionFieldIssues(
  input: Partial<ErrorCorrectionInput>,
): ErrorCorrectionFieldIssue[] {
  return errorCorrectionFields.flatMap((field) => {
    const code = errorCorrectionFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points. */
export interface ErrorCorrectionUnits {
  readonly material: boolean;
  readonly recordedExpense: bigint;
  readonly correctExpense: bigint;
  readonly taxRate: bigint;
  readonly reserveRate: bigint;
}

/** The input as whole units; only for input without field issues. */
export function errorCorrectionUnits(input: ErrorCorrectionInput): ErrorCorrectionUnits {
  return {
    material: input.material === "yes",
    recordedExpense: errorCorrectionFieldUnits(input.recordedExpense),
    correctExpense: errorCorrectionFieldUnits(input.correctExpense),
    taxRate: errorCorrectionFieldUnits(input.taxRate),
    reserveRate: errorCorrectionFieldUnits(input.reserveRate),
  };
}

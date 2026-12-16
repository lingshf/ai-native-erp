import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-66 (D1261 ②): FA-34's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-33's rules); the condition is a
// choice and must be exactly `yes` or `no`. There is no whole-set rule: every combination of
// valid fields can be calculated.

/** The five fields in the page's Tab order: at the reporting date, then after it. */
export const subsequentEventsFields = [
  "conditionExisted",
  "recognisedProvision",
  "settlement",
  "taxRate",
  "reserveRate",
] as const;
export type SubsequentEventsField = (typeof subsequentEventsFields)[number];
/** The inputs as sent: exactly the five keys, every value the typed or chosen text. */
export type SubsequentEventsInput = Readonly<Record<SubsequentEventsField, string>>;

/** The two answers to "did the condition exist at the reporting date". */
export const subsequentEventsConditions = ["yes", "no"] as const;
export type SubsequentEventsCondition = (typeof subsequentEventsConditions)[number];

export type SubsequentEventsFieldCode = "required" | "invalid" | "out_of_range";
export interface SubsequentEventsFieldIssue {
  readonly field: SubsequentEventsField;
  readonly code: SubsequentEventsFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SUBSEQUENT_EVENTS_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const subsequentEventsText = (value: string) => value.trim();

/** 999,999,999.99 in cents: the upper bound of both amounts. */
export const SUBSEQUENT_EVENTS_MAX_CENTS = 99_999_999_999n;
/** 100.00% in hundredths of a percent (basis points): the upper bound of both rates. */
export const SUBSEQUENT_EVENTS_MAX_RATE = 10_000n;
/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

type NumberField = Exclude<SubsequentEventsField, "conditionExisted">;
const upperBound = (field: NumberField) =>
  field === "taxRate" || field === "reserveRate"
    ? SUBSEQUENT_EVENTS_MAX_RATE
    : SUBSEQUENT_EVENTS_MAX_CENTS;

function conditionIssue(text: string): SubsequentEventsFieldCode | undefined {
  if (text === "") return "required";
  return (subsequentEventsConditions as readonly string[]).includes(text) ? undefined : "invalid";
}

function numberIssue(field: NumberField, text: string): SubsequentEventsFieldCode | undefined {
  if (text === "") return "required";
  if (text.length > SUBSEQUENT_EVENTS_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const units = hundredths(text);
  return units < 0n || units > upperBound(field) ? "out_of_range" : undefined;
}

/** One field on its own: required, well formed and within its range. */
export function subsequentEventsFieldIssue(
  field: SubsequentEventsField,
  value: string | undefined,
): SubsequentEventsFieldCode | undefined {
  if (field === "conditionExisted") return conditionIssue(value ?? "");
  return numberIssue(field, subsequentEventsText(value ?? ""));
}

/** A valid number field in hundredths: "1000000.0" and "01000000" are one value. */
export const subsequentEventsFieldUnits = (value: string) =>
  hundredths(subsequentEventsText(value));

/** A valid field as the page echoes it: amounts and rates to two places, E as chosen. */
export function subsequentEventsFieldText(field: SubsequentEventsField, value: string) {
  return field === "conditionExisted" ? value : fixed(subsequentEventsFieldUnits(value), 2);
}

/** Every problem of the five fields, in Tab order. */
export function subsequentEventsFieldIssues(
  input: Partial<SubsequentEventsInput>,
): SubsequentEventsFieldIssue[] {
  return subsequentEventsFields.flatMap((field) => {
    const code = subsequentEventsFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points. */
export interface SubsequentEventsUnits {
  readonly conditionExisted: boolean;
  readonly recognisedProvision: bigint;
  readonly settlement: bigint;
  readonly taxRate: bigint;
  readonly reserveRate: bigint;
}

/** The input as whole units; only for input without field issues. */
export function subsequentEventsUnits(input: SubsequentEventsInput): SubsequentEventsUnits {
  return {
    conditionExisted: input.conditionExisted === "yes",
    recognisedProvision: subsequentEventsFieldUnits(input.recognisedProvision),
    settlement: subsequentEventsFieldUnits(input.settlement),
    taxRate: subsequentEventsFieldUnits(input.taxRate),
    reserveRate: subsequentEventsFieldUnits(input.reserveRate),
  };
}

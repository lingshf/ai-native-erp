import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-91 (D1341): MA-42's field rules, shared by the page and the wire schema, written as
// MA-41's (managerial-statement-analysis-fields.ts). Each field is judged on its own trimmed text
// of at most 20 characters with one range table. All six are amounts with up to two places and no
// sign ("-0" is invalid). The two whole-set rules are the calculation's, in -calc.ts.

/** 999,999,999.99 in cents: the upper bound of every field, as MA-41's. */
const MAX_AMOUNT = 99_999_999_999n;
/** Permanent current assets divide the trough ratio, so they start at 0.01. */
const DIVISOR: readonly [bigint, bigint] = [1n, MAX_AMOUNT];
/** Every other amount may be 0. */
const FROM_ZERO: readonly [bigint, bigint] = [0n, MAX_AMOUNT];

/** The three assets, in Tab order. */
export const workingCapitalFinancingAssetFields = [
  "longTermAssets",
  "stableCurrentAssets",
  "volatileCurrentAssets",
] as const;
/** The three long-term sources, in Tab order. */
export const workingCapitalFinancingSourceFields = [
  "equity",
  "longTermDebt",
  "operatingCurrentLiabilities",
] as const;
/** The six fields in Tab order: the assets, then the sources. */
export const workingCapitalFinancingFields = [
  ...workingCapitalFinancingAssetFields,
  ...workingCapitalFinancingSourceFields,
] as const;
export type WorkingCapitalFinancingField = (typeof workingCapitalFinancingFields)[number];
export type WorkingCapitalFinancingSourceField =
  (typeof workingCapitalFinancingSourceFields)[number];

const ranges: Record<WorkingCapitalFinancingField, readonly [bigint, bigint]> = {
  longTermAssets: FROM_ZERO,
  stableCurrentAssets: DIVISOR,
  volatileCurrentAssets: FROM_ZERO,
  equity: FROM_ZERO,
  longTermDebt: FROM_ZERO,
  operatingCurrentLiabilities: FROM_ZERO,
};

/** The inputs as sent: exactly the six keys, every value the typed text. */
export type WorkingCapitalFinancingInput = Readonly<Record<WorkingCapitalFinancingField, string>>;

export type WorkingCapitalFinancingFieldCode = "required" | "invalid" | "out_of_range";
export interface WorkingCapitalFinancingFieldIssue {
  readonly field: WorkingCapitalFinancingField;
  readonly code: WorkingCapitalFinancingFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const WORKING_CAPITAL_FINANCING_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const workingCapitalFinancingText = (value: string) => value.trim();

/** No sign: "-0", "25%" and "1e3" are invalid; up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function workingCapitalFinancingFieldIssue(
  field: WorkingCapitalFinancingField,
  value: string | undefined,
): WorkingCapitalFinancingFieldCode | undefined {
  const text = workingCapitalFinancingText(value ?? "");
  if (text === "") return "required";
  if (text.length > WORKING_CAPITAL_FINANCING_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const cents = hundredths(text);
  const [lower, upper] = ranges[field];
  return cents < lower || cents > upper ? "out_of_range" : undefined;
}

/** A valid field in cents: "100", "100.00" and "0100" are one amount. */
export const workingCapitalFinancingFieldUnits = (value: string) =>
  hundredths(workingCapitalFinancingText(value));

/** A valid field as the page echoes it, to two places. */
export const workingCapitalFinancingFieldText = (value: string) =>
  fixed(workingCapitalFinancingFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "0.01" and "999999999.99". */
export const workingCapitalFinancingFieldRange = (field: WorkingCapitalFinancingField) =>
  ranges[field].map((cents) => fixed(cents, 2)) as [string, string];

/** Every problem of the six fields, in Tab order. */
export function workingCapitalFinancingFieldIssues(
  input: Partial<WorkingCapitalFinancingInput>,
): WorkingCapitalFinancingFieldIssue[] {
  return workingCapitalFinancingFields.flatMap((field) => {
    const code = workingCapitalFinancingFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** The six amounts in cents. */
export type WorkingCapitalFinancingUnits = Readonly<Record<WorkingCapitalFinancingField, bigint>>;

/** The input in cents; only for input without field issues. */
export function workingCapitalFinancingUnits(
  input: WorkingCapitalFinancingInput,
): WorkingCapitalFinancingUnits {
  return Object.fromEntries(
    workingCapitalFinancingFields.map((field) => [
      field,
      workingCapitalFinancingFieldUnits(input[field]),
    ]),
  ) as WorkingCapitalFinancingUnits;
}

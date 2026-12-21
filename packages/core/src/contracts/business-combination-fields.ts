import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-79 (D1315 ②): FA-39's field rules, shared by the page and the wire schema. The combination
// type is a choice of exactly `nonCommon` or `common`, as FA-36's practicability is. The five
// numbers are each judged on their own trimmed text of at most 20 characters with one range
// table, as MA-35's are: decimals of at most two places without a sign ("-0" is invalid). All six
// fields are always required, and both types take all five numbers. There is no whole-set rule.

/** 999,999,999.99 in cents, FA-14's amount bound. */
const MAX_AMOUNT = 99_999_999_999n;

/** Each number field's range in its units (amounts in cents, the share in basis points). */
const ranges = {
  consideration: [1n, MAX_AMOUNT],
  sharePercent: [5_001n, 10_000n],
  bookNetAssets: [0n, MAX_AMOUNT],
  fairNetAssets: [0n, MAX_AMOUNT],
  sharePremium: [0n, MAX_AMOUNT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type BusinessCombinationNumberField = keyof typeof ranges;
/** The five number fields in Tab order. */
export const businessCombinationNumberFields = Object.keys(
  ranges,
) as BusinessCombinationNumberField[];
export type BusinessCombinationField = "controlType" | BusinessCombinationNumberField;
/** The six fields in the page's Tab order: the combination type, then the numbers. */
export const businessCombinationFields: readonly BusinessCombinationField[] = [
  "controlType",
  ...businessCombinationNumberFields,
];
/** The inputs as sent: exactly the six keys, every value the typed or chosen text. */
export type BusinessCombinationInput = Readonly<Record<BusinessCombinationField, string>>;

/** The two combination types; the page's choice starts at `nonCommon`. */
export const businessCombinationControlTypes = ["nonCommon", "common"] as const;
export type BusinessCombinationControlType = (typeof businessCombinationControlTypes)[number];

export type BusinessCombinationFieldCode = "required" | "invalid" | "out_of_range";
export interface BusinessCombinationFieldIssue {
  readonly field: BusinessCombinationField;
  readonly code: BusinessCombinationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const BUSINESS_COMBINATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const businessCombinationText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "10%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

const isControlType = (value: string): value is BusinessCombinationControlType =>
  (businessCombinationControlTypes as readonly string[]).includes(value);

function controlTypeIssue(value: string): BusinessCombinationFieldCode | undefined {
  if (value === "") return "required";
  return isControlType(value) ? undefined : "invalid";
}

function numberIssue(
  field: BusinessCombinationNumberField,
  value: string,
): BusinessCombinationFieldCode | undefined {
  const text = businessCombinationText(value);
  if (text === "") return "required";
  if (text.length > BUSINESS_COMBINATION_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** One field on its own: required, well formed and within its range. */
export function businessCombinationFieldIssue(
  field: BusinessCombinationField,
  value: string | undefined,
): BusinessCombinationFieldCode | undefined {
  if (field === "controlType") return controlTypeIssue(value ?? "");
  return numberIssue(field, value ?? "");
}

/** A valid number field in its units: "80.0", "080" and "80" are one share. */
export const businessCombinationFieldUnits = (value: string) =>
  hundredths(businessCombinationText(value));

/** A valid field as the page echoes it: numbers to two places, the type as chosen. */
export function businessCombinationFieldText(field: BusinessCombinationField, value: string) {
  return field === "controlType" ? value : fixed(businessCombinationFieldUnits(value), 2);
}

/** A number field's bounds as the page states them, e.g. "50.01" and "100.00". */
export const businessCombinationFieldRange = (field: BusinessCombinationNumberField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the six fields, in Tab order. */
export function businessCombinationFieldIssues(
  input: Partial<BusinessCombinationInput>,
): BusinessCombinationFieldIssue[] {
  return businessCombinationFields.flatMap((field) => {
    const code = businessCombinationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: the type, amounts in cents and the share in basis points. */
export interface BusinessCombinationUnits {
  readonly controlType: BusinessCombinationControlType;
  readonly consideration: bigint;
  readonly sharePercent: bigint;
  readonly bookNetAssets: bigint;
  readonly fairNetAssets: bigint;
  readonly sharePremium: bigint;
}

/** The input as whole units; only for input without field issues. */
export function businessCombinationUnits(
  input: BusinessCombinationInput,
): BusinessCombinationUnits {
  return {
    controlType: input.controlType as BusinessCombinationControlType,
    consideration: businessCombinationFieldUnits(input.consideration),
    sharePercent: businessCombinationFieldUnits(input.sharePercent),
    bookNetAssets: businessCombinationFieldUnits(input.bookNetAssets),
    fairNetAssets: businessCombinationFieldUnits(input.fairNetAssets),
    sharePremium: businessCombinationFieldUnits(input.sharePremium),
  };
}

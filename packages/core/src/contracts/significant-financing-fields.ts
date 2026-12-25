import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-98 (D1364): FA-48's field rules, shared by the page and the wire schema. Four required
// fields: the payment timing is a choice, "deferred" by default, sent as one of its two values
// exactly (FA-43's transfer); the three numbers are judged each on its own trimmed text of at
// most 20 characters with one range table (FA-47's rules). No number takes a sign ("-0" is
// invalid). The consideration is typed with at most two places and kept in cents; the discount
// rate is a percentage of at most two places kept in hundredths of a percent ("10" → 1000); the
// interval is whole years, digits only. There is no whole-set rule.

/** 9,999,999.99 in cents: the largest consideration. */
const MAX_CONSIDERATION = 999_999_999n;
/** Ten years, the longest interval the page takes. */
const MAX_YEARS = 10n;
/** 30.00 % in hundredths of a percent, the highest discount rate the page takes. */
export const SIGNIFICANT_FINANCING_MAX_RATE = 3_000n;

/** When the customer pays: after the goods (deferred) or before them (advance). */
export const significantFinancingTimings = ["deferred", "advance"] as const;
export type SignificantFinancingTiming = (typeof significantFinancingTimings)[number];
/** The choice the page starts with: the sample's deferred payment. */
export const SIGNIFICANT_FINANCING_DEFAULT_TIMING: SignificantFinancingTiming = "deferred";

/** Each number's range in its own units (cents, years or hundredths of a percent), in Tab order. */
const ranges = {
  consideration: [1n, MAX_CONSIDERATION],
  years: [1n, MAX_YEARS],
  discountRate: [0n, SIGNIFICANT_FINANCING_MAX_RATE],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type SignificantFinancingNumberField = keyof typeof ranges;
export type SignificantFinancingField = "timing" | SignificantFinancingNumberField;
/** The three numbers in the page's Tab order. */
export const significantFinancingNumberFields = Object.keys(
  ranges,
) as SignificantFinancingNumberField[];
/** The four fields in the page's Tab order: the choice, then the three numbers. */
export const significantFinancingFields: readonly SignificantFinancingField[] = [
  "timing",
  ...significantFinancingNumberFields,
];
/** The inputs as sent: exactly the four keys, the choice and each number's typed text. */
export type SignificantFinancingInput = Readonly<
  { timing: SignificantFinancingTiming } & Record<SignificantFinancingNumberField, string>
>;

export type SignificantFinancingFieldCode = "required" | "invalid" | "out_of_range";
export interface SignificantFinancingFieldIssue {
  readonly field: SignificantFinancingField;
  readonly code: SignificantFinancingFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SIGNIFICANT_FINANCING_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const significantFinancingText = (value: string) => value.trim();

/** Whether a number counts years, so it takes no decimal point and a numeric keyboard. */
export const significantFinancingFieldWhole = (field: SignificantFinancingNumberField) =>
  field === "years";

/** No sign and up to two places: "-0", "1,000", "10%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
/** Whole years, digits only: "2.5" is invalid. */
const WHOLE = /^\d+$/u;

/** A well-formed number in its units: "1210000", "1210000.00" and "01210000" are one amount. */
const units = (field: SignificantFinancingNumberField, text: string) =>
  significantFinancingFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One number on its own: at most 20 characters, well formed and within its range. */
function numberIssue(field: SignificantFinancingNumberField, text: string) {
  const pattern = significantFinancingFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > SIGNIFICANT_FINANCING_MAX_TEXT || !pattern.test(text)) return "invalid";
  const [lower, upper] = ranges[field];
  const size = units(field, text);
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** One field on its own: required, then the choice matched exactly or the number's rules. */
export function significantFinancingFieldIssue(
  field: SignificantFinancingField,
  value: string | undefined,
): SignificantFinancingFieldCode | undefined {
  const text = significantFinancingText(value ?? "");
  if (text === "") return "required";
  if (field === "timing")
    return (significantFinancingTimings as readonly unknown[]).includes(value)
      ? undefined
      : "invalid";
  return numberIssue(field, text);
}

/** A valid number in its units: cents, whole years or hundredths of a percent. */
export const significantFinancingFieldUnits = (
  field: SignificantFinancingNumberField,
  value: string,
) => units(field, significantFinancingText(value));

const shown = (field: SignificantFinancingNumberField, size: bigint) =>
  significantFinancingFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid number as the page echoes it: years whole, the rest to two places. */
export const significantFinancingFieldText = (
  field: SignificantFinancingNumberField,
  value: string,
) => shown(field, significantFinancingFieldUnits(field, value));

/** A number's bounds as the page states them, e.g. "0.01" and "9999999.99", or "1" and "10". */
export const significantFinancingFieldRange = (field: SignificantFinancingNumberField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the four fields, in Tab order. */
export function significantFinancingFieldIssues(
  input: Partial<Record<SignificantFinancingField, string>>,
): SignificantFinancingFieldIssue[] {
  return significantFinancingFields.flatMap((field) => {
    const code = significantFinancingFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: the choice, the consideration in cents, whole years, the rate in 1/10,000. */
export type SignificantFinancingUnits = Readonly<
  { timing: SignificantFinancingTiming } & Record<SignificantFinancingNumberField, bigint>
>;

/** The input in whole units; only for input without field issues. */
export function significantFinancingUnits(
  input: SignificantFinancingInput,
): SignificantFinancingUnits {
  const numbers = Object.fromEntries(
    significantFinancingNumberFields.map((field) => [
      field,
      significantFinancingFieldUnits(field, input[field]),
    ]),
  ) as Record<SignificantFinancingNumberField, bigint>;
  return { timing: input.timing, ...numbers };
}

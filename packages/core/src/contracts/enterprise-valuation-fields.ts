import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-73 (D1299 ②): MA-32's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-31's are.
// The first two years' free cash flows and the net debt are signed; the third year's cash flow
// and both rates are not. The whole-set rule (the cost of capital above the growth rate) is the
// calculation's, in -calc.ts.

/** The largest amount of a year's cash flow, in cents. */
const MAX_CASH_FLOW = 99_999_999n;
/** The largest net debt, in cents. */
const MAX_NET_DEBT = 99_999_999_999n;

/** Each field's range in its units (amounts in cents, rates in basis points), in Tab order. */
const ranges = {
  fcf1: [-MAX_CASH_FLOW, MAX_CASH_FLOW],
  fcf2: [-MAX_CASH_FLOW, MAX_CASH_FLOW],
  fcf3: [1n, MAX_CASH_FLOW],
  wacc: [1n, 10_000n],
  growthRate: [0n, 5_000n],
  netDebt: [-MAX_NET_DEBT, MAX_NET_DEBT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type EnterpriseValuationField = keyof typeof ranges;
export const enterpriseValuationFields = Object.keys(ranges) as EnterpriseValuationField[];
/** The inputs as sent: exactly the six keys, every value the typed text. */
export type EnterpriseValuationInput = Readonly<Record<EnterpriseValuationField, string>>;

export type EnterpriseValuationFieldCode = "required" | "invalid" | "out_of_range";
export interface EnterpriseValuationFieldIssue {
  readonly field: EnterpriseValuationField;
  readonly code: EnterpriseValuationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const ENTERPRISE_VALUATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const enterpriseValuationText = (value: string) => value.trim();

/** One optional sign, then up to two places: "-0" reads as zero, "10%" and "--1" are invalid. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function enterpriseValuationFieldIssue(
  field: EnterpriseValuationField,
  value: string | undefined,
): EnterpriseValuationFieldCode | undefined {
  const text = enterpriseValuationText(value ?? "");
  if (text === "") return "required";
  if (text.length > ENTERPRISE_VALUATION_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** Whether a field takes a minus sign, so the page offers a keyboard that has one (D1280 ①). */
export const enterpriseValuationFieldSigned = (field: EnterpriseValuationField) =>
  ranges[field][0] < 0n;

/** A valid field in its units: "10.0", "010" and "10" are one rate. */
export const enterpriseValuationFieldUnits = (value: string) =>
  hundredths(enterpriseValuationText(value));

/** A valid field as the page echoes it, to two places. */
export const enterpriseValuationFieldText = (value: string) =>
  fixed(enterpriseValuationFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "-999999.99" and "999999.99". */
export const enterpriseValuationFieldRange = (field: EnterpriseValuationField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the six fields, in Tab order. */
export function enterpriseValuationFieldIssues(
  input: Partial<EnterpriseValuationInput>,
): EnterpriseValuationFieldIssue[] {
  return enterpriseValuationFields.flatMap((field) => {
    const code = enterpriseValuationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points. */
export type EnterpriseValuationUnits = Readonly<Record<EnterpriseValuationField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function enterpriseValuationUnits(
  input: EnterpriseValuationInput,
): EnterpriseValuationUnits {
  const entries = enterpriseValuationFields.map((field) => [
    field,
    enterpriseValuationFieldUnits(input[field]),
  ]);
  return Object.fromEntries(entries) as EnterpriseValuationUnits;
}

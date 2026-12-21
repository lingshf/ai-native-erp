import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-77 (D1311 ②): MA-34's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-33's are.
// No field is signed. The two lives are whole years; every other field is an amount or a rate of
// at most two places. All eight are always required. The whole-set rule (the lease term no longer
// than the tax life) is the calculation's, in -calc.ts.

/** Each field's range in its units (amounts in cents, rates in basis points, years whole). */
const ranges = {
  purchaseCost: [1n, 9_999_999_999n],
  taxLife: [1n, 50n],
  leaseTerm: [1n, 50n],
  annualRent: [1n, 999_999_999n],
  residualProceeds: [0n, 9_999_999_999n],
  taxRate: [0n, 9_999n],
  borrowingRate: [0n, 10_000n],
  residualRate: [0n, 10_000n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type LeaseOrBuyField = keyof typeof ranges;
/** The eight fields in Tab order. */
export const leaseOrBuyFields = Object.keys(ranges) as LeaseOrBuyField[];
/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type LeaseOrBuyInput = Readonly<Record<LeaseOrBuyField, string>>;

export type LeaseOrBuyFieldCode = "required" | "invalid" | "out_of_range";
export interface LeaseOrBuyFieldIssue {
  readonly field: LeaseOrBuyField;
  readonly code: LeaseOrBuyFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const LEASE_OR_BUY_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const leaseOrBuyText = (value: string) => value.trim();

/** Whether a field counts whole years, so it takes no decimal point and a numeric keypad. */
export const leaseOrBuyFieldWhole = (field: LeaseOrBuyField) =>
  field === "taxLife" || field === "leaseTerm";

/** No sign and up to two places: "-0", "8%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
/** Digits only: "8.0" is invalid, "08" reads as 8. */
const WHOLE = /^\d+$/u;

/** A well-formed field's text in its units. */
const sizeOf = (field: LeaseOrBuyField, text: string) =>
  leaseOrBuyFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function leaseOrBuyFieldIssue(
  field: LeaseOrBuyField,
  value: string | undefined,
): LeaseOrBuyFieldCode | undefined {
  const text = leaseOrBuyText(value ?? "");
  if (text === "") return "required";
  const pattern = leaseOrBuyFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > LEASE_OR_BUY_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = sizeOf(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "25.0", "025" and "25" are one rate; "08" and "8" one life. */
export const leaseOrBuyFieldUnits = (field: LeaseOrBuyField, value: string) =>
  sizeOf(field, leaseOrBuyText(value));

const shown = (field: LeaseOrBuyField, size: bigint) =>
  fixed(size, leaseOrBuyFieldWhole(field) ? 0 : 2);

/** A valid field as the page echoes it: whole years, otherwise two places. */
export const leaseOrBuyFieldText = (field: LeaseOrBuyField, value: string) =>
  shown(field, leaseOrBuyFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "99999999.99", or "1" and "50". */
export const leaseOrBuyFieldRange = (field: LeaseOrBuyField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the eight fields, in Tab order. */
export function leaseOrBuyFieldIssues(input: Partial<LeaseOrBuyInput>): LeaseOrBuyFieldIssue[] {
  return leaseOrBuyFields.flatMap((field) => {
    const code = leaseOrBuyFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points, the lives whole. */
export type LeaseOrBuyUnits = Readonly<Record<LeaseOrBuyField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function leaseOrBuyUnits(input: LeaseOrBuyInput): LeaseOrBuyUnits {
  const entries = leaseOrBuyFields.map((field) => [
    field,
    leaseOrBuyFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as LeaseOrBuyUnits;
}

import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-64 (D1256 ②): FA-33's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-31's rules); the whole-set rules
// across fields are held-for-sale-calc.ts's and run only when every field is valid.

/** The seven fields in the page's Tab order: before classification, at it, at the reporting date. */
export const heldForSaleFields = [
  "cost",
  "accumulatedDepreciation",
  "priorImpairment",
  "classificationFairValue",
  "classificationCostsToSell",
  "closingFairValue",
  "closingCostsToSell",
] as const;
export type HeldForSaleField = (typeof heldForSaleFields)[number];
/** The inputs as sent: exactly the seven keys, every value the typed text. */
export type HeldForSaleInput = Readonly<Record<HeldForSaleField, string>>;

export type HeldForSaleFieldCode = "required" | "invalid" | "out_of_range";
export interface HeldForSaleFieldIssue {
  readonly field: HeldForSaleField;
  readonly code: HeldForSaleFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const HELD_FOR_SALE_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const heldForSaleText = (value: string) => value.trim();

/** 999,999,999.99 in cents: every input and every shown figure lies within [0, this]. */
export const HELD_FOR_SALE_MAX_CENTS = 99_999_999_999n;
/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const AMOUNT = /^-?\d+(?:\.\d{1,2})?$/u;
/** The cost alone must be positive; every other field may be zero. */
const lowest = (field: HeldForSaleField) => (field === "cost" ? 1n : 0n);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function heldForSaleFieldIssue(
  field: HeldForSaleField,
  value: string | undefined,
): HeldForSaleFieldCode | undefined {
  const text = heldForSaleText(value ?? "");
  if (text === "") return "required";
  if (text.length > HELD_FOR_SALE_MAX_TEXT || !AMOUNT.test(text)) return "invalid";
  const cents = hundredths(text);
  return cents < lowest(field) || cents > HELD_FOR_SALE_MAX_CENTS ? "out_of_range" : undefined;
}

/** A valid field in whole cents: "540000.0" and "0540000" are one value. */
export const heldForSaleFieldCents = (value: string) => hundredths(heldForSaleText(value));

/** A valid field as the page echoes it, to the cent. */
export const heldForSaleFieldText = (value: string) => fixed(heldForSaleFieldCents(value), 2);

/** Every problem of the seven fields, in Tab order. */
export function heldForSaleFieldIssues(input: Partial<HeldForSaleInput>): HeldForSaleFieldIssue[] {
  return heldForSaleFields.flatMap((field) => {
    const code = heldForSaleFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in whole cents. */
export type HeldForSaleUnits = Readonly<Record<HeldForSaleField, bigint>>;

/** The input as whole cents; only for input without field issues. */
export function heldForSaleUnits(input: HeldForSaleInput): HeldForSaleUnits {
  const entries = heldForSaleFields.map(
    (field) => [field, heldForSaleFieldCents(input[field])] as const,
  );
  return Object.fromEntries(entries) as Record<HeldForSaleField, bigint>;
}

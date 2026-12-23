import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-88 (D1336): FA-43's field rules, shared by the page and the wire schema. Seven required
// fields: the transfer is a choice, "sale" by default (FA-30's default method); the six numbers
// are judged each on its own trimmed text of at most 20 characters with one range table (FA-42's
// rules). No number takes a sign ("-0" is invalid). Amounts are typed with at most two places
// and kept in cents; the discount rate is typed as a percentage of at most two places and kept in
// hundredths of a percent ("5.00" → 500); the term is whole years, digits only. The three
// whole-set rules are the calculation's, in -calc.ts.

/** 999,999,999.99 in cents, FA-14's amount bound. */
export const SALE_LEASEBACK_MAX_AMOUNT = 99_999_999_999n;
/** 99.99 % in hundredths of a percent. */
export const SALE_LEASEBACK_MAX_RATE = 9_999n;
/** Thirty years, the longest leaseback. */
export const SALE_LEASEBACK_MAX_TERM = 30n;

/** Whether the transfer is a sale, as the user chooses it; the page does not judge it. */
export const saleLeasebackTransfers = ["sale", "notSale"] as const;
export type SaleLeasebackTransfer = (typeof saleLeasebackTransfers)[number];
/** The choice the page starts with (FA-30's default method). */
export const SALE_LEASEBACK_DEFAULT_TRANSFER: SaleLeasebackTransfer = "sale";

/** Each number's range in its own units (cents, years or hundredths of a percent), in Tab order. */
const ranges = {
  carryingAmount: [0n, SALE_LEASEBACK_MAX_AMOUNT],
  fairValue: [1n, SALE_LEASEBACK_MAX_AMOUNT],
  price: [1n, SALE_LEASEBACK_MAX_AMOUNT],
  annualRent: [1n, SALE_LEASEBACK_MAX_AMOUNT],
  term: [1n, SALE_LEASEBACK_MAX_TERM],
  discountRate: [1n, SALE_LEASEBACK_MAX_RATE],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type SaleLeasebackNumberField = keyof typeof ranges;
export type SaleLeasebackField = "transfer" | SaleLeasebackNumberField;
/** The six numbers in the page's Tab order. */
export const saleLeasebackNumberFields = Object.keys(ranges) as SaleLeasebackNumberField[];
/** The seven fields in the page's Tab order: the choice, then the six numbers. */
export const saleLeasebackFields: readonly SaleLeasebackField[] = [
  "transfer",
  ...saleLeasebackNumberFields,
];
/** The inputs as sent: exactly the seven keys, the choice and each number's typed text. */
export type SaleLeasebackInput = Readonly<
  { transfer: SaleLeasebackTransfer } & Record<SaleLeasebackNumberField, string>
>;

export type SaleLeasebackFieldCode = "required" | "invalid" | "out_of_range";
export interface SaleLeasebackFieldIssue {
  readonly field: SaleLeasebackField;
  readonly code: SaleLeasebackFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SALE_LEASEBACK_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const saleLeasebackText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "5,400,000" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
/** Whole years, digits only: "2.5" and "-0" are invalid. */
const WHOLE = /^\d+$/u;

const isTerm = (field: SaleLeasebackNumberField) => field === "term";

/** A well-formed number in its units: "5400000.0" and "05400000" are one amount. */
const units = (field: SaleLeasebackNumberField, text: string) =>
  isTerm(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, well formed and within its range. */
export function saleLeasebackFieldIssue(
  field: SaleLeasebackField,
  value: string | undefined,
): SaleLeasebackFieldCode | undefined {
  const text = saleLeasebackText(value ?? "");
  if (text === "") return "required";
  // The choice is sent as one of its two values exactly, never typed.
  if (field === "transfer")
    return (saleLeasebackTransfers as readonly unknown[]).includes(value) ? undefined : "invalid";
  if (text.length > SALE_LEASEBACK_MAX_TEXT || !(isTerm(field) ? WHOLE : DECIMAL).test(text))
    return "invalid";
  const [lower, upper] = ranges[field];
  const amount = units(field, text);
  return amount < lower || amount > upper ? "out_of_range" : undefined;
}

/** A valid number in its units: cents, whole years or hundredths of a percent. */
export const saleLeasebackFieldUnits = (field: SaleLeasebackNumberField, value: string) =>
  units(field, saleLeasebackText(value));

/** A valid number as the page echoes it: the term in whole years, the rest to two places. */
export function saleLeasebackFieldText(field: SaleLeasebackNumberField, value: string) {
  const whole = saleLeasebackFieldUnits(field, value);
  return isTerm(field) ? String(whole) : fixed(whole, 2);
}

/** A number's bounds as the page states them, e.g. "0.01" and "99.99", or "1" and "30". */
export const saleLeasebackFieldRange = (field: SaleLeasebackNumberField) =>
  ranges[field].map((bound) => (isTerm(field) ? String(bound) : fixed(bound, 2))) as [
    string,
    string,
  ];

/** Every problem of the seven fields, in Tab order. */
export function saleLeasebackFieldIssues(
  input: Partial<Record<SaleLeasebackField, string>>,
): SaleLeasebackFieldIssue[] {
  return saleLeasebackFields.flatMap((field) => {
    const code = saleLeasebackFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: the choice, amounts in cents, the term in years, the rate in 1/10,000. */
export type SaleLeasebackUnits = Readonly<
  { transfer: SaleLeasebackTransfer } & Record<SaleLeasebackNumberField, bigint>
>;

/** The input in whole units; only for input without field issues. */
export function saleLeasebackUnits(input: SaleLeasebackInput): SaleLeasebackUnits {
  const numbers = Object.fromEntries(
    saleLeasebackNumberFields.map((field) => [field, saleLeasebackFieldUnits(field, input[field])]),
  ) as Record<SaleLeasebackNumberField, bigint>;
  return { transfer: input.transfer, ...numbers };
}

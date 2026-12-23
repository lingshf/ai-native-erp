import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-92 (D1347 ②): FA-45's field rules, shared by the page and the wire schema, written as
// MA-40's (project-sensitivity-fields.ts). Each field is judged on its own trimmed text of at most
// 20 characters with one range table. The five amounts and the rate take up to two places; the
// three point counts are whole numbers ("10000.5" and "5.0" are invalid). None takes a sign ("-0"
// is invalid). The three whole-set rules are the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent, the unit of the expected redemption rate. */
export const CUSTOMER_LOYALTY_POINTS_PERCENT = 10_000n;
const MAX_AMOUNT = 99_999_999_999n;
const MAX_POINTS = 9_999_999n;

/** Each field's range: amounts in cents, the rate in 0.01%, points whole, in Tab order. */
const ranges = {
  contractPrice: [1n, MAX_AMOUNT],
  goodsStandalonePrice: [1n, MAX_AMOUNT],
  pointsGranted: [1n, MAX_POINTS],
  pointValue: [1n, 9_999n],
  expectedRedemptionRate: [1n, CUSTOMER_LOYALTY_POINTS_PERCENT],
  pointsRedeemed: [0n, MAX_POINTS],
  expectedTotalRedemption: [1n, MAX_POINTS],
  priorPointsRevenue: [0n, MAX_AMOUNT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type CustomerLoyaltyPointsField = keyof typeof ranges;
/** The eight fields in Tab order. */
export const customerLoyaltyPointsFields = Object.keys(ranges) as CustomerLoyaltyPointsField[];
/** The page's two field groups: the contract and its allocation, then redemption at period end. */
export const customerLoyaltyPointsFieldGroups = {
  contract: customerLoyaltyPointsFields.slice(0, 5),
  redemption: customerLoyaltyPointsFields.slice(5),
} as const;
/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type CustomerLoyaltyPointsInput = Readonly<Record<CustomerLoyaltyPointsField, string>>;

const wholeFields: ReadonlySet<CustomerLoyaltyPointsField> = new Set([
  "pointsGranted",
  "pointsRedeemed",
  "expectedTotalRedemption",
]);

export type CustomerLoyaltyPointsFieldCode = "required" | "invalid" | "out_of_range";
export interface CustomerLoyaltyPointsFieldIssue {
  readonly field: CustomerLoyaltyPointsField;
  readonly code: CustomerLoyaltyPointsFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const CUSTOMER_LOYALTY_POINTS_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const customerLoyaltyPointsText = (value: string) => value.trim();

/** Whether a field counts points, so it takes no decimal point and a numeric keyboard. */
export const customerLoyaltyPointsFieldWhole = (field: CustomerLoyaltyPointsField) =>
  wholeFields.has(field);

/** No sign: "-0", "95%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole points, or hundredths (cents, or 0.01%). */
const units = (field: CustomerLoyaltyPointsField, text: string) =>
  customerLoyaltyPointsFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function customerLoyaltyPointsFieldIssue(
  field: CustomerLoyaltyPointsField,
  value: string | undefined,
): CustomerLoyaltyPointsFieldCode | undefined {
  const text = customerLoyaltyPointsText(value ?? "");
  if (text === "") return "required";
  const pattern = customerLoyaltyPointsFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > CUSTOMER_LOYALTY_POINTS_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "100000", "100000.00" and "0100000" are one price. */
export const customerLoyaltyPointsFieldUnits = (field: CustomerLoyaltyPointsField, value: string) =>
  units(field, customerLoyaltyPointsText(value));

const shown = (field: CustomerLoyaltyPointsField, size: bigint) =>
  customerLoyaltyPointsFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: points as whole numbers, the rest to two places. */
export const customerLoyaltyPointsFieldText = (field: CustomerLoyaltyPointsField, value: string) =>
  shown(field, customerLoyaltyPointsFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "100.00", or "1" and "9999999". */
export const customerLoyaltyPointsFieldRange = (field: CustomerLoyaltyPointsField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the eight fields, in Tab order. */
export function customerLoyaltyPointsFieldIssues(
  input: Partial<CustomerLoyaltyPointsInput>,
): CustomerLoyaltyPointsFieldIssue[] {
  return customerLoyaltyPointsFields.flatMap((field) => {
    const code = customerLoyaltyPointsFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, the rate in hundredths of a percent, points whole. */
export type CustomerLoyaltyPointsUnits = Readonly<Record<CustomerLoyaltyPointsField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function customerLoyaltyPointsUnits(
  input: CustomerLoyaltyPointsInput,
): CustomerLoyaltyPointsUnits {
  const entries = customerLoyaltyPointsFields.map((field) => [
    field,
    customerLoyaltyPointsFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as CustomerLoyaltyPointsUnits;
}

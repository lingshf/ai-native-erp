import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-94 (D1352): FA-46's field rules, shared by the page and the wire schema, written as
// FA-45's (customer-loyalty-points-fields.ts). Each field is judged on its own trimmed text of at
// most 20 characters with one range table. The unit price, the unit cost and the two return rates
// take up to two places; the two unit counts are whole numbers ("5000.5" and "5.0" are invalid).
// None takes a sign ("-0" is invalid). The one whole-set rule is the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent, the unit of both return rates. */
export const SALES_WITH_RIGHT_OF_RETURN_PERCENT = 10_000n;
const MAX_UNITS = 99_999n;
/** 9,999.99 in cents: the upper bound of the unit price and the unit cost. */
const MAX_UNIT_AMOUNT = 999_999n;

/** Each field's range: amounts in cents, rates in 0.01%, units whole, in Tab order. */
const ranges = {
  quantitySold: [1n, MAX_UNITS],
  unitPrice: [1n, MAX_UNIT_AMOUNT],
  unitCost: [1n, MAX_UNIT_AMOUNT],
  expectedReturnRate: [0n, SALES_WITH_RIGHT_OF_RETURN_PERCENT],
  revisedReturnRate: [0n, SALES_WITH_RIGHT_OF_RETURN_PERCENT],
  unitsReturned: [0n, MAX_UNITS],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type SalesWithRightOfReturnField = keyof typeof ranges;
/** The six fields in Tab order. */
export const salesWithRightOfReturnFields = Object.keys(ranges) as SalesWithRightOfReturnField[];
/** The page's two field groups: at sale, then the balance sheet date and the period end. */
export const salesWithRightOfReturnFieldGroups = {
  atSale: salesWithRightOfReturnFields.slice(0, 4),
  afterSale: salesWithRightOfReturnFields.slice(4),
} as const;
/** The inputs as sent: exactly the six keys, every value the typed text. */
export type SalesWithRightOfReturnInput = Readonly<Record<SalesWithRightOfReturnField, string>>;

const wholeFields: ReadonlySet<SalesWithRightOfReturnField> = new Set([
  "quantitySold",
  "unitsReturned",
]);

export type SalesWithRightOfReturnFieldCode = "required" | "invalid" | "out_of_range";
export interface SalesWithRightOfReturnFieldIssue {
  readonly field: SalesWithRightOfReturnField;
  readonly code: SalesWithRightOfReturnFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SALES_WITH_RIGHT_OF_RETURN_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const salesWithRightOfReturnText = (value: string) => value.trim();

/** Whether a field counts units, so it takes no decimal point and a numeric keyboard. */
export const salesWithRightOfReturnFieldWhole = (field: SalesWithRightOfReturnField) =>
  wholeFields.has(field);

/** No sign: "-0", "20%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole units, or hundredths (cents, or 0.01%). */
const units = (field: SalesWithRightOfReturnField, text: string) =>
  salesWithRightOfReturnFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function salesWithRightOfReturnFieldIssue(
  field: SalesWithRightOfReturnField,
  value: string | undefined,
): SalesWithRightOfReturnFieldCode | undefined {
  const text = salesWithRightOfReturnText(value ?? "");
  if (text === "") return "required";
  const pattern = salesWithRightOfReturnFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > SALES_WITH_RIGHT_OF_RETURN_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "500", "500.00" and "0500" are one price. */
export const salesWithRightOfReturnFieldUnits = (
  field: SalesWithRightOfReturnField,
  value: string,
) => units(field, salesWithRightOfReturnText(value));

const shown = (field: SalesWithRightOfReturnField, size: bigint) =>
  salesWithRightOfReturnFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: units as whole numbers, the rest to two places. */
export const salesWithRightOfReturnFieldText = (
  field: SalesWithRightOfReturnField,
  value: string,
) => shown(field, salesWithRightOfReturnFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "9999.99", or "1" and "99999". */
export const salesWithRightOfReturnFieldRange = (field: SalesWithRightOfReturnField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the six fields, in Tab order. */
export function salesWithRightOfReturnFieldIssues(
  input: Partial<SalesWithRightOfReturnInput>,
): SalesWithRightOfReturnFieldIssue[] {
  return salesWithRightOfReturnFields.flatMap((field) => {
    const code = salesWithRightOfReturnFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in hundredths of a percent, units whole. */
export type SalesWithRightOfReturnUnits = Readonly<Record<SalesWithRightOfReturnField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function salesWithRightOfReturnUnits(
  input: SalesWithRightOfReturnInput,
): SalesWithRightOfReturnUnits {
  const entries = salesWithRightOfReturnFields.map((field) => [
    field,
    salesWithRightOfReturnFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as SalesWithRightOfReturnUnits;
}

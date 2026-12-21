import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-76 (D1310 ②): MA-33's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-32's are.
// No field is signed. The units produced are a whole number; every other field is an amount or a
// rate of at most two places. There is no whole-set rule: every valid input has a result.

/** Each field's range in its units (amounts in cents, rates in basis points, units whole). */
const ranges = {
  directMaterials: [1n, 99_999_999n],
  directLabour: [0n, 99_999_999n],
  variableOverhead: [0n, 99_999_999n],
  fixedOverhead: [0n, 99_999_999_999n],
  quantity: [1n, 9_999_999n],
  fullCostMarkup: [0n, 50_000n],
  variableCostMarkup: [0n, 100_000n],
  targetPrice: [1n, 999_999_999n],
  targetMargin: [0n, 9_999n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type ProductPricingField = keyof typeof ranges;
/** The nine fields in Tab order. */
export const productPricingFields = Object.keys(ranges) as ProductPricingField[];
/** The inputs as sent: exactly the nine keys, every value the typed text. */
export type ProductPricingInput = Readonly<Record<ProductPricingField, string>>;

export type ProductPricingFieldCode = "required" | "invalid" | "out_of_range";
export interface ProductPricingFieldIssue {
  readonly field: ProductPricingField;
  readonly code: ProductPricingFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const PRODUCT_PRICING_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const productPricingText = (value: string) => value.trim();

/** Whether a field is the whole number of units produced (the page offers a numeric keypad). */
export const productPricingFieldWhole = (field: ProductPricingField) => field === "quantity";

/** No sign and up to two places: "-0", "30%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
/** Digits only: "10000.0" is invalid, "010000" reads as 10,000. */
const WHOLE = /^\d+$/u;

/** A well-formed field's text in its units. */
const sizeOf = (field: ProductPricingField, text: string) =>
  productPricingFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function productPricingFieldIssue(
  field: ProductPricingField,
  value: string | undefined,
): ProductPricingFieldCode | undefined {
  const text = productPricingText(value ?? "");
  if (text === "") return "required";
  const pattern = productPricingFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > PRODUCT_PRICING_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = sizeOf(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "30.0", "030" and "30" are one rate. */
export const productPricingFieldUnits = (field: ProductPricingField, value: string) =>
  sizeOf(field, productPricingText(value));

/** A valid field as the page echoes it: the units produced whole, the rest to two places. */
export function productPricingFieldText(field: ProductPricingField, value: string): string {
  const units = productPricingFieldUnits(field, value);
  return fixed(units, productPricingFieldWhole(field) ? 0 : 2);
}

/** A field's bounds as the page states them, e.g. "0.01" and "999999.99", or "1" and "9999999". */
export const productPricingFieldRange = (field: ProductPricingField) =>
  ranges[field].map((size) => fixed(size, productPricingFieldWhole(field) ? 0 : 2)) as [
    string,
    string,
  ];

/** Every problem of the nine fields, in Tab order. */
export function productPricingFieldIssues(
  input: Partial<ProductPricingInput>,
): ProductPricingFieldIssue[] {
  return productPricingFields.flatMap((field) => {
    const code = productPricingFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, rates in basis points, the units produced whole. */
export type ProductPricingUnits = Readonly<Record<ProductPricingField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function productPricingUnits(input: ProductPricingInput): ProductPricingUnits {
  const entries = productPricingFields.map((field) => [
    field,
    productPricingFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as ProductPricingUnits;
}

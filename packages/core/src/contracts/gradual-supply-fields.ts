import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-95 (D1353): MA-44's field rules, shared by the page and the wire schema, written as
// MA-43's (safety-stock-fields.ts). Each field is judged on its own trimmed text of at most 20
// characters with one range table. Annual demand is a whole number ("3600.0" is invalid); the
// other seven take up to two places. None takes a sign ("-0" is invalid). The one whole-set rule
// is the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent: the carrying rate's upper bound and its scale. */
export const GRADUAL_SUPPLY_RATE_UNITS = 10_000n;
/** 999,999.99 in hundredths: the upper bound of every money and daily quantity field. */
const MAX_HUNDREDTHS = 99_999_999n;

/** The three field groups in Tab order: demand, then making, then buying. */
export const gradualSupplyFieldGroups = {
  demand: ["annualDemand", "dailyUsage", "carryingRate"],
  make: ["setupCost", "makeUnitCost", "dailyOutput"],
  buy: ["orderCost", "buyUnitPrice"],
} as const;
export type GradualSupplyFieldGroup = keyof typeof gradualSupplyFieldGroups;
export type GradualSupplyField = (typeof gradualSupplyFieldGroups)[GradualSupplyFieldGroup][number];

/** The eight fields in Tab order. */
export const gradualSupplyFields: readonly GradualSupplyField[] = [
  ...gradualSupplyFieldGroups.demand,
  ...gradualSupplyFieldGroups.make,
  ...gradualSupplyFieldGroups.buy,
];

/** Each field's range in its units: pieces for annual demand, 0.01% for the rate, else 0.01. */
const ranges: Readonly<Record<GradualSupplyField, readonly [bigint, bigint]>> = {
  annualDemand: [1n, 9_999_999n],
  dailyUsage: [1n, MAX_HUNDREDTHS],
  carryingRate: [1n, GRADUAL_SUPPLY_RATE_UNITS],
  setupCost: [1n, MAX_HUNDREDTHS],
  makeUnitCost: [1n, MAX_HUNDREDTHS],
  dailyOutput: [1n, MAX_HUNDREDTHS],
  orderCost: [1n, MAX_HUNDREDTHS],
  buyUnitPrice: [1n, MAX_HUNDREDTHS],
};

/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type GradualSupplyInput = Readonly<Record<GradualSupplyField, string>>;

export type GradualSupplyFieldCode = "required" | "invalid" | "out_of_range";
export interface GradualSupplyFieldIssue {
  readonly field: GradualSupplyField;
  readonly code: GradualSupplyFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const GRADUAL_SUPPLY_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const gradualSupplyText = (value: string) => value.trim();

/** Whether a field is a whole number, so it takes no decimal point and a numeric keyboard. */
export const gradualSupplyFieldWhole = (field: GradualSupplyField) => field === "annualDemand";

/** No sign: "-0", "5%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole pieces, or hundredths (cents, 0.01 or 0.01%). */
const units = (field: GradualSupplyField, text: string) =>
  gradualSupplyFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function gradualSupplyFieldIssue(
  field: GradualSupplyField,
  value: string | undefined,
): GradualSupplyFieldCode | undefined {
  const text = gradualSupplyText(value ?? "");
  if (text === "") return "required";
  const pattern = gradualSupplyFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > GRADUAL_SUPPLY_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "600", "600.00" and "0600" are one setup cost. */
export const gradualSupplyFieldUnits = (field: GradualSupplyField, value: string) =>
  units(field, gradualSupplyText(value));

const shown = (field: GradualSupplyField, size: bigint) =>
  gradualSupplyFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: annual demand whole, the rest to two places. */
export const gradualSupplyFieldText = (field: GradualSupplyField, value: string) =>
  shown(field, gradualSupplyFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "999999.99", or "1" and "9999999". */
export const gradualSupplyFieldRange = (field: GradualSupplyField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the eight fields, in Tab order. */
export function gradualSupplyFieldIssues(
  input: Partial<GradualSupplyInput>,
): GradualSupplyFieldIssue[] {
  return gradualSupplyFields.flatMap((field) => {
    const code = gradualSupplyFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in its units; field names as on the wire. */
export type GradualSupplyUnits = Readonly<Record<GradualSupplyField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function gradualSupplyUnits(input: GradualSupplyInput): GradualSupplyUnits {
  const entries = gradualSupplyFields.map((field) => [
    field,
    gradualSupplyFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as GradualSupplyUnits;
}

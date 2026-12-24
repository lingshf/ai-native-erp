import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-96 (D1361): FA-47's field rules, shared by the page and the wire schema, written as FA-46's
// (sales-with-right-of-return-fields.ts). Each field is judged on its own trimmed text of at most
// 20 characters with one range table. The six amounts take up to two places; the two month counts
// are whole numbers ("60.5" and "6.0" are invalid). None takes a sign ("-0" is invalid). The one
// whole-set rule is the calculation's, in -calc.ts.

/** 9,999,999.99 in cents: the upper bound of every amount. */
const MAX_AMOUNT = 999_999_999n;
const MAX_MONTHS = 120n;
const AMOUNT = [0n, MAX_AMOUNT] as const;

/** Each field's range: amounts in cents, months whole, in Tab order. */
const ranges = {
  incrementalCost: AMOUNT,
  otherAcquisitionCost: AMOUNT,
  qualifyingFulfilmentCost: AMOUNT,
  otherFulfilmentCost: AMOUNT,
  amortisationMonths: [1n, MAX_MONTHS],
  elapsedMonths: [0n, MAX_MONTHS],
  remainingConsideration: AMOUNT,
  costsToCome: AMOUNT,
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type ContractCostsField = keyof typeof ranges;
/** The eight fields in Tab order. */
export const contractCostsFields = Object.keys(ranges) as ContractCostsField[];
/** The page's three field groups: obtaining, fulfilling, then amortisation and the test. */
export const contractCostsFieldGroups = {
  obtain: contractCostsFields.slice(0, 2),
  fulfil: contractCostsFields.slice(2, 4),
  test: contractCostsFields.slice(4),
} as const;
/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type ContractCostsInput = Readonly<Record<ContractCostsField, string>>;

const wholeFields: ReadonlySet<ContractCostsField> = new Set([
  "amortisationMonths",
  "elapsedMonths",
]);

export type ContractCostsFieldCode = "required" | "invalid" | "out_of_range";
export interface ContractCostsFieldIssue {
  readonly field: ContractCostsField;
  readonly code: ContractCostsFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const CONTRACT_COSTS_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const contractCostsText = (value: string) => value.trim();

/** Whether a field counts months, so it takes no decimal point and a numeric keyboard. */
export const contractCostsFieldWhole = (field: ContractCostsField) => wholeFields.has(field);

/** No sign: "-0", "1,000" and "1e3" are invalid; amounts take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole months, or cents. */
const units = (field: ContractCostsField, text: string) =>
  contractCostsFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function contractCostsFieldIssue(
  field: ContractCostsField,
  value: string | undefined,
): ContractCostsFieldCode | undefined {
  const text = contractCostsText(value ?? "");
  if (text === "") return "required";
  const pattern = contractCostsFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > CONTRACT_COSTS_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "120000", "120000.00" and "0120000" are one amount. */
export const contractCostsFieldUnits = (field: ContractCostsField, value: string) =>
  units(field, contractCostsText(value));

const shown = (field: ContractCostsField, size: bigint) =>
  contractCostsFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: months as whole numbers, amounts to two places. */
export const contractCostsFieldText = (field: ContractCostsField, value: string) =>
  shown(field, contractCostsFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.00" and "9999999.99", or "1" and "120". */
export const contractCostsFieldRange = (field: ContractCostsField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the eight fields, in Tab order. */
export function contractCostsFieldIssues(
  input: Partial<ContractCostsInput>,
): ContractCostsFieldIssue[] {
  return contractCostsFields.flatMap((field) => {
    const code = contractCostsFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, months whole. */
export type ContractCostsUnits = Readonly<Record<ContractCostsField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function contractCostsUnits(input: ContractCostsInput): ContractCostsUnits {
  const entries = contractCostsFields.map((field) => [
    field,
    contractCostsFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as ContractCostsUnits;
}

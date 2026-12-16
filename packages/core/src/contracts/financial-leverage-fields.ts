import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-65 (D1258 ②): MA-27's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table (MA-26's rules);
// the whole-set rule across fields is financial-leverage-calc.ts's and runs only when every field
// is valid.

const MAX_AMOUNT = 99_999_999_999n;
const MAX_SHARES = 9_999_999_999n;

/**
 * Each field's kind and range, in the page's Tab order: amounts in cents, the tax rate in 0.01
 * percent (25.00 is 2500), shares whole. The contribution margin and the new interest must be
 * positive, the rate stays below 100% so that 1 − T is never 0.
 */
const ranges = {
  contributionMargin: ["decimal", 1n, MAX_AMOUNT],
  fixedOperatingCost: ["decimal", 0n, MAX_AMOUNT],
  existingInterest: ["decimal", 0n, MAX_AMOUNT],
  preferredDividend: ["decimal", 0n, MAX_AMOUNT],
  taxRate: ["decimal", 0n, 9_999n],
  existingShares: ["shares", 1n, MAX_SHARES],
  newShares: ["shares", 1n, MAX_SHARES],
  newInterest: ["decimal", 1n, MAX_AMOUNT],
} as const satisfies Record<string, readonly ["decimal" | "shares", bigint, bigint]>;

export type FinancialLeverageField = keyof typeof ranges;
export const financialLeverageFields = Object.keys(ranges) as FinancialLeverageField[];
/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type FinancialLeverageInput = Readonly<Record<FinancialLeverageField, string>>;

export type FinancialLeverageFieldCode = "required" | "invalid" | "out_of_range";
export interface FinancialLeverageFieldIssue {
  readonly field: FinancialLeverageField;
  readonly code: FinancialLeverageFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const FINANCIAL_LEVERAGE_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const financialLeverageText = (value: string) => value.trim();

/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const DECIMAL = /^-?\d+(?:\.\d{1,2})?$/u;
/** Shares are whole: no sign, no decimals. */
const SHARES = /^\d+$/u;
const patterns = { decimal: DECIMAL, shares: SHARES } as const;

/** A well-formed field in its units: cents, 0.01 percent or shares. */
export function financialLeverageFieldUnits(field: FinancialLeverageField, value: string) {
  const text = financialLeverageText(value);
  return ranges[field][0] === "shares" ? BigInt(text) : hundredths(text);
}

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function financialLeverageFieldIssue(
  field: FinancialLeverageField,
  value: string | undefined,
): FinancialLeverageFieldCode | undefined {
  const text = financialLeverageText(value ?? "");
  if (text === "") return "required";
  const [kind, low, high] = ranges[field];
  if (text.length > FINANCIAL_LEVERAGE_MAX_TEXT || !patterns[kind].test(text)) return "invalid";
  const units = financialLeverageFieldUnits(field, text);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** Every problem of the eight fields, in Tab order. */
export function financialLeverageFieldIssues(
  input: Partial<FinancialLeverageInput>,
): FinancialLeverageFieldIssue[] {
  return financialLeverageFields.flatMap((field) => {
    const code = financialLeverageFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in its units. */
export type FinancialLeverageUnits = Readonly<Record<FinancialLeverageField, bigint>>;

/** The input in its units; only for input without field issues. */
export function financialLeverageUnits(input: FinancialLeverageInput): FinancialLeverageUnits {
  const entries = financialLeverageFields.map(
    (field) => [field, financialLeverageFieldUnits(field, input[field])] as const,
  );
  return Object.fromEntries(entries) as Record<FinancialLeverageField, bigint>;
}

import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-63 (D1251 ②): FA-32's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-31's rules); there is no
// cross-field rule, so negative net assets are calculated as usual.

/** The nine fields in the page's Tab order: foreign-currency figures, opening yuan, rates. */
export const fxStatementTranslationFields = [
  "totalAssets",
  "totalLiabilities",
  "paidInCapital",
  "netProfit",
  "openingRetainedEarnings",
  "openingTranslationDifference",
  "closingRate",
  "capitalRate",
  "averageRate",
] as const;
export type FxStatementTranslationField = (typeof fxStatementTranslationFields)[number];
/** The inputs as sent: exactly the nine keys, every value the typed text. */
export type FxStatementTranslationInput = Readonly<Record<FxStatementTranslationField, string>>;

export type FxStatementTranslationFieldCode = "required" | "invalid" | "out_of_range";
export interface FxStatementTranslationFieldIssue {
  readonly field: FxStatementTranslationField;
  readonly code: FxStatementTranslationFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const FX_STATEMENT_TRANSLATION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const fxStatementTranslationText = (value: string) => value.trim();

/** A well-formed rate of at most four places as whole ten-thousandths, keeping its sign. */
export function tenThousandths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(4, "0"));
  return negative ? -size : size;
}

const MAX_AMOUNT = 99_999_999_999n;
const MAX_RATE = 999_999n;
/** A sign parses so that −1 reads as out of range. */
const AMOUNT = /^-?\d+(?:\.\d{1,2})?$/u;
const RATE = /^-?\d+(?:\.\d{1,4})?$/u;

interface Rule {
  readonly pattern: RegExp;
  readonly units: (text: string) => bigint;
  readonly range: readonly [bigint, bigint];
  readonly places: number;
}
const positiveAmount: Rule = {
  pattern: AMOUNT,
  units: hundredths,
  range: [1n, MAX_AMOUNT],
  places: 2,
};
const signedAmount: Rule = {
  pattern: AMOUNT,
  units: hundredths,
  range: [-MAX_AMOUNT, MAX_AMOUNT],
  places: 2,
};
const rate: Rule = { pattern: RATE, units: tenThousandths, range: [1n, MAX_RATE], places: 4 };

const rules: Readonly<Record<FxStatementTranslationField, Rule>> = {
  totalAssets: positiveAmount,
  totalLiabilities: positiveAmount,
  paidInCapital: positiveAmount,
  netProfit: signedAmount,
  openingRetainedEarnings: signedAmount,
  openingTranslationDifference: signedAmount,
  closingRate: rate,
  capitalRate: rate,
  averageRate: rate,
};

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function fxStatementTranslationFieldIssue(
  field: FxStatementTranslationField,
  value: string | undefined,
): FxStatementTranslationFieldCode | undefined {
  const text = fxStatementTranslationText(value ?? "");
  if (text === "") return "required";
  const rule = rules[field];
  if (text.length > FX_STATEMENT_TRANSLATION_MAX_TEXT || !rule.pattern.test(text)) return "invalid";
  const [low, high] = rule.range;
  const units = rule.units(text);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** A valid field's value in whole units (cents or ten-thousandths): "7.1" and "07.1000" are one. */
export const fxStatementTranslationFieldUnits = (
  field: FxStatementTranslationField,
  value: string,
) => rules[field].units(fxStatementTranslationText(value));

/** A valid field as the page echoes it: an amount to the cent, a rate to four places. */
export const fxStatementTranslationFieldText = (
  field: FxStatementTranslationField,
  value: string,
) => fixed(fxStatementTranslationFieldUnits(field, value), rules[field].places);

/** Every problem of the nine fields, in Tab order. */
export function fxStatementTranslationFieldIssues(
  input: Partial<FxStatementTranslationInput>,
): FxStatementTranslationFieldIssue[] {
  return fxStatementTranslationFields.flatMap((field) => {
    const code = fxStatementTranslationFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in whole cents, rates in whole ten-thousandths. */
export type FxStatementTranslationUnits = Readonly<Record<FxStatementTranslationField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function fxStatementTranslationUnits(
  input: FxStatementTranslationInput,
): FxStatementTranslationUnits {
  const entries = fxStatementTranslationFields.map(
    (field) => [field, fxStatementTranslationFieldUnits(field, input[field])] as const,
  );
  return Object.fromEntries(entries) as Record<FxStatementTranslationField, bigint>;
}

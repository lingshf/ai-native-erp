import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-97 (D1362): MA-45's field rules, shared by the page and the wire schema, written as
// MA-44's (gradual-supply-fields.ts). Each field is judged on its own trimmed text of at most 20
// characters with one range table. The two lives are whole numbers ("3.5" is invalid); the other
// five take up to two places. None takes a sign ("-100" is invalid). The one whole-set rule is the
// calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent: the scale of the cost of capital. */
export const UNEQUAL_LIFE_PROJECTS_RATE_UNITS = 10_000n;
/** 9,999,999.99 in cents: the upper bound of every money field. */
const MAX_CENTS = 999_999_999n;

/** The three field groups in Tab order: project A, project B, then discounting. */
export const unequalLifeProjectsFieldGroups = {
  projectA: ["investmentA", "annualCashFlowA", "lifeA"],
  projectB: ["investmentB", "annualCashFlowB", "lifeB"],
  discounting: ["discountRate"],
} as const;
export type UnequalLifeProjectsFieldGroup = keyof typeof unequalLifeProjectsFieldGroups;
export type UnequalLifeProjectsField =
  (typeof unequalLifeProjectsFieldGroups)[UnequalLifeProjectsFieldGroup][number];

/** The seven fields in Tab order. */
export const unequalLifeProjectsFields: readonly UnequalLifeProjectsField[] = [
  ...unequalLifeProjectsFieldGroups.projectA,
  ...unequalLifeProjectsFieldGroups.projectB,
  ...unequalLifeProjectsFieldGroups.discounting,
];

/** Each field's range in its units: whole years for the lives, 0.01% for the rate, else cents. */
const ranges: Readonly<Record<UnequalLifeProjectsField, readonly [bigint, bigint]>> = {
  investmentA: [1n, MAX_CENTS],
  annualCashFlowA: [1n, MAX_CENTS],
  lifeA: [1n, 20n],
  investmentB: [1n, MAX_CENTS],
  annualCashFlowB: [1n, MAX_CENTS],
  lifeB: [1n, 20n],
  discountRate: [100n, 5_000n],
};

/** The inputs as sent: exactly the seven keys, every value the typed text. */
export type UnequalLifeProjectsInput = Readonly<Record<UnequalLifeProjectsField, string>>;

export type UnequalLifeProjectsFieldCode = "required" | "invalid" | "out_of_range";
export interface UnequalLifeProjectsFieldIssue {
  readonly field: UnequalLifeProjectsField;
  readonly code: UnequalLifeProjectsFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const UNEQUAL_LIFE_PROJECTS_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const unequalLifeProjectsText = (value: string) => value.trim();

/** Whether a field is a whole number, so it takes no decimal point and a numeric keyboard. */
export const unequalLifeProjectsFieldWhole = (field: UnequalLifeProjectsField) =>
  field === "lifeA" || field === "lifeB";

/** No sign: "-100", "10%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole years, or hundredths (cents or 0.01%). */
const units = (field: UnequalLifeProjectsField, text: string) =>
  unequalLifeProjectsFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function unequalLifeProjectsFieldIssue(
  field: UnequalLifeProjectsField,
  value: string | undefined,
): UnequalLifeProjectsFieldCode | undefined {
  const text = unequalLifeProjectsText(value ?? "");
  if (text === "") return "required";
  const pattern = unequalLifeProjectsFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > UNEQUAL_LIFE_PROJECTS_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "100000", "100000.00" and "0100000" are one investment. */
export const unequalLifeProjectsFieldUnits = (field: UnequalLifeProjectsField, value: string) =>
  units(field, unequalLifeProjectsText(value));

const shown = (field: UnequalLifeProjectsField, size: bigint) =>
  unequalLifeProjectsFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: the lives whole, the rest to two places. */
export const unequalLifeProjectsFieldText = (field: UnequalLifeProjectsField, value: string) =>
  shown(field, unequalLifeProjectsFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "9999999.99", or "1" and "20". */
export const unequalLifeProjectsFieldRange = (field: UnequalLifeProjectsField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the seven fields, in Tab order. */
export function unequalLifeProjectsFieldIssues(
  input: Partial<UnequalLifeProjectsInput>,
): UnequalLifeProjectsFieldIssue[] {
  return unequalLifeProjectsFields.flatMap((field) => {
    const code = unequalLifeProjectsFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in its units; field names as on the wire. */
export type UnequalLifeProjectsUnits = Readonly<Record<UnequalLifeProjectsField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function unequalLifeProjectsUnits(
  input: UnequalLifeProjectsInput,
): UnequalLifeProjectsUnits {
  const entries = unequalLifeProjectsFields.map((field) => [
    field,
    unequalLifeProjectsFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as UnequalLifeProjectsUnits;
}

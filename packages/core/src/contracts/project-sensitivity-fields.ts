import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-87 (D1332 ②): MA-40's field rules, shared by the page and the wire schema, written as
// MA-39's (convertible-bond-fields.ts). Each field is judged on its own trimmed text of at most
// 20 characters with one range table. The four amounts and two percentages take up to two places;
// the life and the volume are whole numbers ("5.0" is invalid). None takes a sign ("-0" is
// invalid). The two whole-set rules are the calculation's, in -calc.ts.

/** 100.00% in hundredths of a percent, the unit of both percentages here. */
export const PERCENT_UNITS = 10_000n;
/** The longest life, as MA-39's longest term. */
export const MAX_LIFE = 10n;
const MAX_LARGE_AMOUNT = 999_999_999n;
const MAX_UNIT_AMOUNT = 999_999n;

/** Each field's range: amounts in cents, percentages in 0.01%, the rest whole, in Tab order. */
const ranges = {
  investment: [1n, MAX_LARGE_AMOUNT],
  life: [1n, MAX_LIFE],
  volume: [1n, 99_999n],
  price: [1n, MAX_UNIT_AMOUNT],
  unitVariableCost: [1n, MAX_UNIT_AMOUNT],
  fixedCost: [1n, MAX_LARGE_AMOUNT],
  taxRate: [0n, 9_999n],
  discountRate: [1n, 9_999n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type ProjectSensitivityField = keyof typeof ranges;
/** The eight fields in Tab order. */
export const projectSensitivityFields = Object.keys(ranges) as ProjectSensitivityField[];
/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type ProjectSensitivityInput = Readonly<Record<ProjectSensitivityField, string>>;

/** The four amounts, which the sentences and the page group by thousands. */
export const projectSensitivityAmountFields = [
  "investment",
  "price",
  "unitVariableCost",
  "fixedCost",
] as const satisfies readonly ProjectSensitivityField[];

export type ProjectSensitivityFieldCode = "required" | "invalid" | "out_of_range";
export interface ProjectSensitivityFieldIssue {
  readonly field: ProjectSensitivityField;
  readonly code: ProjectSensitivityFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const PROJECT_SENSITIVITY_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const projectSensitivityText = (value: string) => value.trim();

/** Whether a field is a whole number, so it takes no decimal point and a numeric keyboard. */
export const projectSensitivityFieldWhole = (field: ProjectSensitivityField) =>
  field === "life" || field === "volume";

/** No sign: "-0", "25%" and "1e3" are invalid; decimals take up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
const WHOLE = /^\d+$/u;

/** A well-formed field in its units: whole, or hundredths (cents, or 0.01%). */
const units = (field: ProjectSensitivityField, text: string) =>
  projectSensitivityFieldWhole(field) ? BigInt(text) : hundredths(text);

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function projectSensitivityFieldIssue(
  field: ProjectSensitivityField,
  value: string | undefined,
): ProjectSensitivityFieldCode | undefined {
  const text = projectSensitivityText(value ?? "");
  if (text === "") return "required";
  const pattern = projectSensitivityFieldWhole(field) ? WHOLE : DECIMAL;
  if (text.length > PROJECT_SENSITIVITY_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = units(field, text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "100", "100.00" and "0100" are one price. */
export const projectSensitivityFieldUnits = (field: ProjectSensitivityField, value: string) =>
  units(field, projectSensitivityText(value));

const shown = (field: ProjectSensitivityField, size: bigint) =>
  projectSensitivityFieldWhole(field) ? String(size) : fixed(size, 2);

/** A valid field as the page echoes it: whole numbers as they are, the rest to two places. */
export const projectSensitivityFieldText = (field: ProjectSensitivityField, value: string) =>
  shown(field, projectSensitivityFieldUnits(field, value));

/** A field's bounds as the page states them, e.g. "0.01" and "9999999.99", or "1" and "10". */
export const projectSensitivityFieldRange = (field: ProjectSensitivityField) =>
  ranges[field].map((size) => shown(field, size)) as [string, string];

/** Every problem of the eight fields, in Tab order. */
export function projectSensitivityFieldIssues(
  input: Partial<ProjectSensitivityInput>,
): ProjectSensitivityFieldIssue[] {
  return projectSensitivityFields.flatMap((field) => {
    const code = projectSensitivityFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, percentages in hundredths of a percent, the rest whole. */
export type ProjectSensitivityUnits = Readonly<Record<ProjectSensitivityField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function projectSensitivityUnits(input: ProjectSensitivityInput): ProjectSensitivityUnits {
  const entries = projectSensitivityFields.map((field) => [
    field,
    projectSensitivityFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as ProjectSensitivityUnits;
}

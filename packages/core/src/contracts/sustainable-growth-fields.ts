import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-80 (D1316 ②): MA-36's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-35's are.
// All five are decimals of at most two places, without a sign ("-0" is invalid). The whole-set
// rule (return on equity × retention at least 100%) is the calculation's, in -calc.ts.

/** Each field's range in hundredths: percentages in 0.01%, the two multiples in 0.01. */
const ranges = {
  profitMargin: [1n, 10_000n],
  assetTurnover: [1n, 10_000n],
  equityMultiplier: [100n, 10_000n],
  retentionRatio: [0n, 10_000n],
  plannedGrowth: [0n, 10_000n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type SustainableGrowthField = keyof typeof ranges;
/** The five fields in Tab order. */
export const sustainableGrowthFields = Object.keys(ranges) as SustainableGrowthField[];
/** The inputs as sent: exactly the five keys, every value the typed text. */
export type SustainableGrowthInput = Readonly<Record<SustainableGrowthField, string>>;

export type SustainableGrowthFieldCode = "required" | "invalid" | "out_of_range";
export interface SustainableGrowthFieldIssue {
  readonly field: SustainableGrowthField;
  readonly code: SustainableGrowthFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const SUSTAINABLE_GROWTH_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const sustainableGrowthText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "40%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function sustainableGrowthFieldIssue(
  field: SustainableGrowthField,
  value: string | undefined,
): SustainableGrowthFieldCode | undefined {
  const text = sustainableGrowthText(value ?? "");
  if (text === "") return "required";
  if (text.length > SUSTAINABLE_GROWTH_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in hundredths: "12.0", "012" and "12" are one rate. */
export const sustainableGrowthFieldUnits = (_field: SustainableGrowthField, value: string) =>
  hundredths(sustainableGrowthText(value));

/** A valid field as the page echoes it, to two places. */
export const sustainableGrowthFieldText = (field: SustainableGrowthField, value: string) =>
  fixed(sustainableGrowthFieldUnits(field, value), 2);

/** A field's bounds as the page states them, e.g. "1.00" and "100.00". */
export const sustainableGrowthFieldRange = (field: SustainableGrowthField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the five fields, in Tab order. */
export function sustainableGrowthFieldIssues(
  input: Partial<SustainableGrowthInput>,
): SustainableGrowthFieldIssue[] {
  return sustainableGrowthFields.flatMap((field) => {
    const code = sustainableGrowthFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in hundredths of its unit (percent or times). */
export type SustainableGrowthUnits = Readonly<Record<SustainableGrowthField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function sustainableGrowthUnits(input: SustainableGrowthInput): SustainableGrowthUnits {
  const entries = sustainableGrowthFields.map((field) => [
    field,
    sustainableGrowthFieldUnits(field, input[field]),
  ]);
  return Object.fromEntries(entries) as SustainableGrowthUnits;
}

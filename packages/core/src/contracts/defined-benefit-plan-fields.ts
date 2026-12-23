import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-84 (D1326 ②): FA-41's field rules, shared by the page and the wire schema. All eight
// fields are required decimals of at most two places without a sign ("-0" is invalid), each
// judged on its own trimmed text of at most 20 characters with one range table, as FA-40's
// amounts are. Amounts are kept in cents; the discount rate is typed as a percentage and kept in
// hundredths of a percent ("5.00" → 500). The two whole-set rules are the calculation's, in
// -calc.ts.

/** 999,999,999.99 in cents, FA-14's amount bound. */
export const DEFINED_BENEFIT_PLAN_MAX_AMOUNT = 99_999_999_999n;
/** 100.00 % in hundredths of a percent. */
export const DEFINED_BENEFIT_PLAN_MAX_RATE = 10_000n;

const amount = [0n, DEFINED_BENEFIT_PLAN_MAX_AMOUNT] as const;

/** Each field's range in its own units (cents, or hundredths of a percent), in Tab order. */
const ranges = {
  openingObligation: amount,
  openingAssets: amount,
  discountRate: [0n, DEFINED_BENEFIT_PLAN_MAX_RATE],
  currentServiceCost: amount,
  contributions: amount,
  benefitsPaid: amount,
  closingObligation: [1n, DEFINED_BENEFIT_PLAN_MAX_AMOUNT],
  closingAssets: amount,
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type DefinedBenefitPlanField = keyof typeof ranges;
/** The eight fields in the page's Tab order. */
export const definedBenefitPlanFields = Object.keys(ranges) as DefinedBenefitPlanField[];
/** The inputs as sent: exactly the eight keys, every value the typed text. */
export type DefinedBenefitPlanInput = Readonly<Record<DefinedBenefitPlanField, string>>;

export type DefinedBenefitPlanFieldCode = "required" | "invalid" | "out_of_range";
export interface DefinedBenefitPlanFieldIssue {
  readonly field: DefinedBenefitPlanField;
  readonly code: DefinedBenefitPlanFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const DEFINED_BENEFIT_PLAN_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const definedBenefitPlanText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "870元" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, well formed and within its range. */
export function definedBenefitPlanFieldIssue(
  field: DefinedBenefitPlanField,
  value: string | undefined,
): DefinedBenefitPlanFieldCode | undefined {
  const text = definedBenefitPlanText(value ?? "");
  if (text === "") return "required";
  if (text.length > DEFINED_BENEFIT_PLAN_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const units = hundredths(text);
  const [lower, upper] = ranges[field];
  return units < lower || units > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "870.0", "0870" and "870" are one amount. */
export const definedBenefitPlanFieldUnits = (value: string) =>
  hundredths(definedBenefitPlanText(value));

/** A valid field as the page echoes it, to two places. */
export const definedBenefitPlanFieldText = (value: string) =>
  fixed(definedBenefitPlanFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "0.01" and "999999999.99". */
export const definedBenefitPlanFieldRange = (field: DefinedBenefitPlanField) =>
  ranges[field].map((units) => fixed(units, 2)) as [string, string];

/** Every problem of the eight fields, in Tab order. */
export function definedBenefitPlanFieldIssues(
  input: Partial<DefinedBenefitPlanInput>,
): DefinedBenefitPlanFieldIssue[] {
  return definedBenefitPlanFields.flatMap((field) => {
    const code = definedBenefitPlanFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, the discount rate in hundredths of a percent. */
export type DefinedBenefitPlanUnits = Readonly<Record<DefinedBenefitPlanField, bigint>>;

/** The input in whole units; only for input without field issues. */
export function definedBenefitPlanUnits(input: DefinedBenefitPlanInput): DefinedBenefitPlanUnits {
  return Object.fromEntries(
    definedBenefitPlanFields.map((field) => [field, definedBenefitPlanFieldUnits(input[field])]),
  ) as Record<DefinedBenefitPlanField, bigint>;
}

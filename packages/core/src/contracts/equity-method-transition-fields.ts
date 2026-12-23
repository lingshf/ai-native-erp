import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-86 (D1331 ②): FA-42's field rules, shared by the page and the wire schema. All ten fields
// are required decimals of at most two places, each judged on its own trimmed text of at most 20
// characters with one range table (FA-41's rules). The three investee profit and OCI fields are
// signed as FA-36's are ("-0" reads as zero); the other seven take no sign ("-0" is invalid, as
// FA-41's). Amounts are kept in cents; percentages are typed as percentages and kept in
// hundredths of a percent ("60.00" → 6000). The three whole-set rules are the calculation's, in
// -calc.ts.

/** 999,999,999.99 in cents, FA-14's amount bound. */
export const EQUITY_METHOD_TRANSITION_MAX_AMOUNT = 99_999_999_999n;
/** 100.00 % in hundredths of a percent. */
export const EQUITY_METHOD_TRANSITION_MAX_PERCENT = 10_000n;

const amount = [0n, EQUITY_METHOD_TRANSITION_MAX_AMOUNT] as const;
const signedAmount = [
  -EQUITY_METHOD_TRANSITION_MAX_AMOUNT,
  EQUITY_METHOD_TRANSITION_MAX_AMOUNT,
] as const;

/** Each field's range in its own units (cents, or hundredths of a percent), in Tab order. */
const ranges = {
  originalCost: [1n, EQUITY_METHOD_TRANSITION_MAX_AMOUNT],
  originalPercent: [5_001n, EQUITY_METHOD_TRANSITION_MAX_PERCENT],
  acquisitionFairNetAssets: amount,
  disposedPercent: [1n, 9_999n],
  disposalProceeds: amount,
  priorProfit: signedAmount,
  priorDividends: amount,
  currentProfit: signedAmount,
  ociChange: signedAmount,
  reserveRate: [0n, EQUITY_METHOD_TRANSITION_MAX_PERCENT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type EquityMethodTransitionField = keyof typeof ranges;
/** The ten fields in the page's Tab order. */
export const equityMethodTransitionFields = Object.keys(ranges) as EquityMethodTransitionField[];
/** The three fields that may be negative: a loss or a decrease. */
export const equityMethodTransitionSignedFields: readonly EquityMethodTransitionField[] = [
  "priorProfit",
  "currentProfit",
  "ociChange",
];
/** The inputs as sent: exactly the ten keys, every value the typed text. */
export type EquityMethodTransitionInput = Readonly<Record<EquityMethodTransitionField, string>>;

export type EquityMethodTransitionFieldCode = "required" | "invalid" | "out_of_range";
export interface EquityMethodTransitionFieldIssue {
  readonly field: EquityMethodTransitionField;
  readonly code: EquityMethodTransitionFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const EQUITY_METHOD_TRANSITION_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const equityMethodTransitionText = (value: string) => value.trim();

/** No sign and up to two places: "-0", "1,500,000" and "1e3" are invalid. */
const UNSIGNED = /^\d+(?:\.\d{1,2})?$/u;
/** FA-36's signed number: a leading minus, and "-0" reads as zero. */
const SIGNED = /^-?\d+(?:\.\d{1,2})?$/u;

const pattern = (field: EquityMethodTransitionField) =>
  equityMethodTransitionSignedFields.includes(field) ? SIGNED : UNSIGNED;

/** One field on its own: required, well formed and within its range. */
export function equityMethodTransitionFieldIssue(
  field: EquityMethodTransitionField,
  value: string | undefined,
): EquityMethodTransitionFieldCode | undefined {
  const text = equityMethodTransitionText(value ?? "");
  if (text === "") return "required";
  if (text.length > EQUITY_METHOD_TRANSITION_MAX_TEXT || !pattern(field).test(text))
    return "invalid";
  const units = hundredths(text);
  const [lower, upper] = ranges[field];
  return units < lower || units > upper ? "out_of_range" : undefined;
}

/** A valid field in its units: "2600000.0", "02600000" are one amount and "-0" is zero. */
export const equityMethodTransitionFieldUnits = (value: string) =>
  hundredths(equityMethodTransitionText(value));

/** A valid field as the page echoes it, to two places. */
export const equityMethodTransitionFieldText = (value: string) =>
  fixed(equityMethodTransitionFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "50.01" and "100.00". */
export const equityMethodTransitionFieldRange = (field: EquityMethodTransitionField) =>
  ranges[field].map((units) => fixed(units, 2)) as [string, string];

/** Every problem of the ten fields, in Tab order. */
export function equityMethodTransitionFieldIssues(
  input: Partial<EquityMethodTransitionInput>,
): EquityMethodTransitionFieldIssue[] {
  return equityMethodTransitionFields.flatMap((field) => {
    const code = equityMethodTransitionFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, percentages in hundredths of a percent. */
export type EquityMethodTransitionUnits = Readonly<Record<EquityMethodTransitionField, bigint>>;

/** The input in whole units; only for input without field issues. */
export function equityMethodTransitionUnits(
  input: EquityMethodTransitionInput,
): EquityMethodTransitionUnits {
  return Object.fromEntries(
    equityMethodTransitionFields.map((field) => [
      field,
      equityMethodTransitionFieldUnits(input[field]),
    ]),
  ) as Record<EquityMethodTransitionField, bigint>;
}

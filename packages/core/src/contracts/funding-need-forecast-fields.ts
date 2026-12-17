import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-70 (D1278 ②): MA-29's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (MA-28's rules) with one range table;
// the whole-set rule across fields is funding-need-forecast-calc.ts's and runs only when every
// field is valid.

const MAX_AMOUNT = 99_999_999_999n;
/** 100.00% in hundredths of a percent (basis points). */
const MAX_RATIO = 10_000n;

/**
 * Each field's range in its units (amounts in cents, ratios in basis points), in the page's Tab
 * order. Both sales must be positive: base sales divide the change, and the whole-set rule
 * compares the two.
 */
const ranges = {
  baseSales: [1n, MAX_AMOUNT],
  forecastSales: [1n, MAX_AMOUNT],
  operatingAssets: [0n, MAX_AMOUNT],
  operatingLiabilities: [0n, MAX_AMOUNT],
  netProfitMargin: [0n, MAX_RATIO],
  payoutRatio: [0n, MAX_RATIO],
  financialAssets: [0n, MAX_AMOUNT],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type FundingNeedForecastField = keyof typeof ranges;
export const fundingNeedForecastFields = Object.keys(ranges) as FundingNeedForecastField[];
/** The inputs as sent: exactly the seven keys, every value the typed text. */
export type FundingNeedForecastInput = Readonly<Record<FundingNeedForecastField, string>>;

export type FundingNeedForecastFieldCode = "required" | "invalid" | "out_of_range";
export interface FundingNeedForecastFieldIssue {
  readonly field: FundingNeedForecastField;
  readonly code: FundingNeedForecastFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const FUNDING_NEED_FORECAST_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const fundingNeedForecastText = (value: string) => value.trim();

/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function fundingNeedForecastFieldIssue(
  field: FundingNeedForecastField,
  value: string | undefined,
): FundingNeedForecastFieldCode | undefined {
  const text = fundingNeedForecastText(value ?? "");
  if (text === "") return "required";
  if (text.length > FUNDING_NEED_FORECAST_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const units = hundredths(text);
  const [lower, upper] = ranges[field];
  return units < lower || units > upper ? "out_of_range" : undefined;
}

/** A valid field in hundredths: "6000000.0" and "06000000" are one value. */
export const fundingNeedForecastFieldUnits = (value: string) =>
  hundredths(fundingNeedForecastText(value));

/** A valid field as the page echoes it: amounts and ratios to two places. */
export const fundingNeedForecastFieldText = (value: string) =>
  fixed(fundingNeedForecastFieldUnits(value), 2);

/** Every problem of the seven fields, in Tab order. */
export function fundingNeedForecastFieldIssues(
  input: Partial<FundingNeedForecastInput>,
): FundingNeedForecastFieldIssue[] {
  return fundingNeedForecastFields.flatMap((field) => {
    const code = fundingNeedForecastFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, ratios in basis points. */
export type FundingNeedForecastUnits = Readonly<Record<FundingNeedForecastField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function fundingNeedForecastUnits(
  input: FundingNeedForecastInput,
): FundingNeedForecastUnits {
  const entries = fundingNeedForecastFields.map((field) => [
    field,
    fundingNeedForecastFieldUnits(input[field]),
  ]);
  return Object.fromEntries(entries) as FundingNeedForecastUnits;
}

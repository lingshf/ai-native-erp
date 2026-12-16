import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-68 (D1265 ②): MA-28's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-33's rules). There is no whole-set
// rule: every combination of valid fields can be calculated.

/** The four fields in the page's Tab order: the profit and the investment plan, then the payout. */
export const dividendPolicyFields = [
  "netIncome",
  "investmentRequirement",
  "targetEquityRatio",
  "payoutRatio",
] as const;
export type DividendPolicyField = (typeof dividendPolicyFields)[number];
/** The inputs as sent: exactly the four keys, every value the typed text. */
export type DividendPolicyInput = Readonly<Record<DividendPolicyField, string>>;

export type DividendPolicyFieldCode = "required" | "invalid" | "out_of_range";
export interface DividendPolicyFieldIssue {
  readonly field: DividendPolicyField;
  readonly code: DividendPolicyFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const DIVIDEND_POLICY_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const dividendPolicyText = (value: string) => value.trim();

/** 999,999,999.99 in cents: the upper bound of both amounts. */
export const DIVIDEND_POLICY_MAX_CENTS = 99_999_999_999n;
/** 100.00% in hundredths of a percent (basis points): the upper bound of both ratios. */
export const DIVIDEND_POLICY_MAX_RATIO = 10_000n;
/** A sign parses so that −0.01 reads as out of range and −0 as zero. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

const upperBound = (field: DividendPolicyField) =>
  field === "targetEquityRatio" || field === "payoutRatio"
    ? DIVIDEND_POLICY_MAX_RATIO
    : DIVIDEND_POLICY_MAX_CENTS;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function dividendPolicyFieldIssue(
  field: DividendPolicyField,
  value: string | undefined,
): DividendPolicyFieldCode | undefined {
  const text = dividendPolicyText(value ?? "");
  if (text === "") return "required";
  if (text.length > DIVIDEND_POLICY_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const units = hundredths(text);
  return units < 0n || units > upperBound(field) ? "out_of_range" : undefined;
}

/** A valid field in hundredths: "2000000.0" and "02000000" are one value. */
export const dividendPolicyFieldUnits = (value: string) => hundredths(dividendPolicyText(value));

/** A valid field as the page echoes it: amounts and ratios to two places. */
export const dividendPolicyFieldText = (value: string) => fixed(dividendPolicyFieldUnits(value), 2);

/** Every problem of the four fields, in Tab order. */
export function dividendPolicyFieldIssues(
  input: Partial<DividendPolicyInput>,
): DividendPolicyFieldIssue[] {
  return dividendPolicyFields.flatMap((field) => {
    const code = dividendPolicyFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: amounts in cents, ratios in basis points. */
export type DividendPolicyUnits = Readonly<Record<DividendPolicyField, bigint>>;

/** The input as whole units; only for input without field issues. */
export function dividendPolicyUnits(input: DividendPolicyInput): DividendPolicyUnits {
  return {
    netIncome: dividendPolicyFieldUnits(input.netIncome),
    investmentRequirement: dividendPolicyFieldUnits(input.investmentRequirement),
    targetEquityRatio: dividendPolicyFieldUnits(input.targetEquityRatio),
    payoutRatio: dividendPolicyFieldUnits(input.payoutRatio),
  };
}

import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-83 (D1322 ②): MA-38's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters with one range table, as MA-37's are.
// The five percentages take no sign ("-0" is invalid); the correlation is signed, as MA-32's
// cash flows ("-0" reads as zero). All six take up to two places and are whole hundredths:
// percentages of a percent (10.00% = 1000), the correlation of one (0.20 = 20).

/** Each field's range in hundredths, in Tab order. */
const ranges = {
  returnA: [0n, 10_000n],
  stdDevA: [0n, 10_000n],
  returnB: [0n, 10_000n],
  stdDevB: [0n, 10_000n],
  weightA: [0n, 10_000n],
  correlation: [-100n, 100n],
} as const satisfies Record<string, readonly [bigint, bigint]>;

export type PortfolioRiskField = keyof typeof ranges;
/** The six fields in Tab order. */
export const portfolioRiskFields = Object.keys(ranges) as PortfolioRiskField[];
/** The inputs as sent: exactly the six keys, every value the typed text. */
export type PortfolioRiskInput = Readonly<Record<PortfolioRiskField, string>>;

export type PortfolioRiskFieldCode = "required" | "invalid" | "out_of_range";
export interface PortfolioRiskFieldIssue {
  readonly field: PortfolioRiskField;
  readonly code: PortfolioRiskFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const PORTFOLIO_RISK_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const portfolioRiskText = (value: string) => value.trim();

/** Whether a field takes a minus sign, so the page offers a keyboard that has one (D1280 ①). */
export const portfolioRiskFieldSigned = (field: PortfolioRiskField) => ranges[field][0] < 0n;

/** No sign: "-0", "12%" and "1e3" are invalid. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;
/** One optional minus: "-0" reads as zero, "+0.5" and "--1" are invalid. */
const SIGNED = /^-?\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function portfolioRiskFieldIssue(
  field: PortfolioRiskField,
  value: string | undefined,
): PortfolioRiskFieldCode | undefined {
  const text = portfolioRiskText(value ?? "");
  if (text === "") return "required";
  const pattern = portfolioRiskFieldSigned(field) ? SIGNED : DECIMAL;
  if (text.length > PORTFOLIO_RISK_MAX_TEXT || !pattern.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in hundredths: "0.2", "00.20" and "0.20" are one correlation; "-0" is 0. */
export const portfolioRiskFieldUnits = (value: string) => hundredths(portfolioRiskText(value));

/** A valid field as the page echoes it, to two places; zero never shows a minus sign. */
export const portfolioRiskFieldText = (value: string) => fixed(portfolioRiskFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "0.00" and "100.00", or "-1.00" and "1.00". */
export const portfolioRiskFieldRange = (field: PortfolioRiskField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the six fields, in Tab order. */
export function portfolioRiskFieldIssues(
  input: Partial<PortfolioRiskInput>,
): PortfolioRiskFieldIssue[] {
  return portfolioRiskFields.flatMap((field) => {
    const code = portfolioRiskFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in whole hundredths. */
export type PortfolioRiskUnits = Readonly<Record<PortfolioRiskField, bigint>>;

/** The input as whole hundredths; only for input without field issues. */
export function portfolioRiskUnits(input: PortfolioRiskInput): PortfolioRiskUnits {
  const entries = portfolioRiskFields.map((field) => [
    field,
    portfolioRiskFieldUnits(input[field]),
  ]);
  return Object.fromEntries(entries) as PortfolioRiskUnits;
}

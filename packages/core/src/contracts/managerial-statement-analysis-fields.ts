import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-89 (D1337 ②): MA-41's field rules, shared by the page and the wire schema, written as
// MA-40's (project-sensitivity-fields.ts). Each field is judged on its own trimmed text of at most
// 20 characters with one range table. All ten are amounts with up to two places and no sign
// ("-0" is invalid). The three whole-set rules are the calculation's, in -calc.ts.

/** 999,999,999.99 in cents: the upper bound of every field, as MA-29's. */
const MAX_AMOUNT = 99_999_999_999n;
/** Revenue, net operating assets and net debt are divisors, so they start at 0.01. */
const DIVISOR: readonly [bigint, bigint] = [1n, MAX_AMOUNT];
/** After-tax operating profit and interest may be 0. */
const FROM_ZERO: readonly [bigint, bigint] = [0n, MAX_AMOUNT];

/** One year's five amounts, in Tab order within the year. */
export const managerialStatementAnalysisItems = [
  "revenue",
  "operatingProfit",
  "interest",
  "netOperatingAssets",
  "netDebt",
] as const;
export type ManagerialStatementAnalysisItem = (typeof managerialStatementAnalysisItems)[number];

const itemRanges: Record<ManagerialStatementAnalysisItem, readonly [bigint, bigint]> = {
  revenue: DIVISOR,
  operatingProfit: FROM_ZERO,
  interest: FROM_ZERO,
  netOperatingAssets: DIVISOR,
  netDebt: DIVISOR,
};

/** The two years, prior first, as the page groups the fields. */
export const managerialStatementAnalysisYears = ["prior", "current"] as const;
export type ManagerialStatementAnalysisYear = (typeof managerialStatementAnalysisYears)[number];

const capitalised = (item: ManagerialStatementAnalysisItem) =>
  `${item[0]?.toUpperCase()}${item.slice(1)}` as Capitalize<ManagerialStatementAnalysisItem>;
export type ManagerialStatementAnalysisField =
  `${ManagerialStatementAnalysisYear}${Capitalize<ManagerialStatementAnalysisItem>}`;

/** One year's field for one item, e.g. "currentInterest". */
export const managerialStatementAnalysisField = (
  year: ManagerialStatementAnalysisYear,
  item: ManagerialStatementAnalysisItem,
): ManagerialStatementAnalysisField => `${year}${capitalised(item)}`;

/** The ten fields in Tab order: the prior year's five, then this year's. */
export const managerialStatementAnalysisFields = managerialStatementAnalysisYears.flatMap((year) =>
  managerialStatementAnalysisItems.map((item) => managerialStatementAnalysisField(year, item)),
);

const ranges = Object.fromEntries(
  managerialStatementAnalysisYears.flatMap((year) =>
    managerialStatementAnalysisItems.map((item) => [
      managerialStatementAnalysisField(year, item),
      itemRanges[item],
    ]),
  ),
) as Record<ManagerialStatementAnalysisField, readonly [bigint, bigint]>;

/** The inputs as sent: exactly the ten keys, every value the typed text. */
export type ManagerialStatementAnalysisInput = Readonly<
  Record<ManagerialStatementAnalysisField, string>
>;

export type ManagerialStatementAnalysisFieldCode = "required" | "invalid" | "out_of_range";
export interface ManagerialStatementAnalysisFieldIssue {
  readonly field: ManagerialStatementAnalysisField;
  readonly code: ManagerialStatementAnalysisFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const MANAGERIAL_STATEMENT_ANALYSIS_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const managerialStatementAnalysisText = (value: string) => value.trim();

/** No sign: "-0", "25%" and "1e3" are invalid; up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function managerialStatementAnalysisFieldIssue(
  field: ManagerialStatementAnalysisField,
  value: string | undefined,
): ManagerialStatementAnalysisFieldCode | undefined {
  const text = managerialStatementAnalysisText(value ?? "");
  if (text === "") return "required";
  if (text.length > MANAGERIAL_STATEMENT_ANALYSIS_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const cents = hundredths(text);
  const [lower, upper] = ranges[field];
  return cents < lower || cents > upper ? "out_of_range" : undefined;
}

/** A valid field in cents: "100", "100.00" and "0100" are one amount. */
export const managerialStatementAnalysisFieldUnits = (value: string) =>
  hundredths(managerialStatementAnalysisText(value));

/** A valid field as the page echoes it, to two places. */
export const managerialStatementAnalysisFieldText = (value: string) =>
  fixed(managerialStatementAnalysisFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "0.01" and "999999999.99". */
export const managerialStatementAnalysisFieldRange = (field: ManagerialStatementAnalysisField) =>
  ranges[field].map((cents) => fixed(cents, 2)) as [string, string];

/** Every problem of the ten fields, in Tab order. */
export function managerialStatementAnalysisFieldIssues(
  input: Partial<ManagerialStatementAnalysisInput>,
): ManagerialStatementAnalysisFieldIssue[] {
  return managerialStatementAnalysisFields.flatMap((field) => {
    const code = managerialStatementAnalysisFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** One year's five amounts in cents. */
export type ManagerialStatementAnalysisYearUnits = Readonly<
  Record<ManagerialStatementAnalysisItem, bigint>
>;
export type ManagerialStatementAnalysisUnits = Readonly<
  Record<ManagerialStatementAnalysisYear, ManagerialStatementAnalysisYearUnits>
>;

/** The input in cents, by year; only for input without field issues. */
export function managerialStatementAnalysisUnits(
  input: ManagerialStatementAnalysisInput,
): ManagerialStatementAnalysisUnits {
  const year = (which: ManagerialStatementAnalysisYear) =>
    Object.fromEntries(
      managerialStatementAnalysisItems.map((item) => [
        item,
        managerialStatementAnalysisFieldUnits(input[managerialStatementAnalysisField(which, item)]),
      ]),
    ) as ManagerialStatementAnalysisYearUnits;
  return { prior: year("prior"), current: year("current") };
}

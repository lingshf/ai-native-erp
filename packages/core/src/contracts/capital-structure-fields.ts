import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-99 (D1365): MA-46's field rules, shared by the page and the wire schema, written as
// MA-45's (unequal-life-projects-fields.ts). Each field is judged on its own trimmed text of at
// most 20 characters with one range table. All thirteen take up to two places and no sign
// ("-100" and "25%" are invalid). The whole-set rules are the calculation's, in -calc.ts.

/** 999,999,999.99 in cents: the upper bound of every money field. */
const MAX_CENTS = 99_999_999_999n;

/** The four field groups in Tab order: company and market, then plans 1 to 3. */
export const capitalStructureFieldGroups = {
  market: ["ebit", "taxRate", "riskFree", "marketReturn"],
  plan1: ["debt1", "debtRate1", "beta1"],
  plan2: ["debt2", "debtRate2", "beta2"],
  plan3: ["debt3", "debtRate3", "beta3"],
} as const;
export type CapitalStructureFieldGroup = keyof typeof capitalStructureFieldGroups;
export type CapitalStructureField =
  (typeof capitalStructureFieldGroups)[CapitalStructureFieldGroup][number];

/** The thirteen fields in Tab order. */
export const capitalStructureFields: readonly CapitalStructureField[] = [
  ...capitalStructureFieldGroups.market,
  ...capitalStructureFieldGroups.plan1,
  ...capitalStructureFieldGroups.plan2,
  ...capitalStructureFieldGroups.plan3,
];

const DEBT = [0n, MAX_CENTS] as const;
const DEBT_RATE = [0n, 3_000n] as const;
const BETA = [1n, 500n] as const;

/** Each field's range in hundredths: cents for money, 0.01% for rates, 0.01 for beta. */
const ranges: Readonly<Record<CapitalStructureField, readonly [bigint, bigint]>> = {
  ebit: [1n, MAX_CENTS],
  taxRate: [0n, 5_000n],
  riskFree: [0n, 2_000n],
  marketReturn: [0n, 4_000n],
  debt1: DEBT,
  debtRate1: DEBT_RATE,
  beta1: BETA,
  debt2: DEBT,
  debtRate2: DEBT_RATE,
  beta2: BETA,
  debt3: DEBT,
  debtRate3: DEBT_RATE,
  beta3: BETA,
};

/** The inputs as sent: exactly the thirteen keys, every value the typed text. */
export type CapitalStructureInput = Readonly<Record<CapitalStructureField, string>>;

export type CapitalStructureFieldCode = "required" | "invalid" | "out_of_range";
export interface CapitalStructureFieldIssue {
  readonly field: CapitalStructureField;
  readonly code: CapitalStructureFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const CAPITAL_STRUCTURE_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const capitalStructureText = (value: string) => value.trim();

/** No sign: "-100", "25%" and "1e3" are invalid; up to two places. */
const DECIMAL = /^\d+(?:\.\d{1,2})?$/u;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function capitalStructureFieldIssue(
  field: CapitalStructureField,
  value: string | undefined,
): CapitalStructureFieldCode | undefined {
  const text = capitalStructureText(value ?? "");
  if (text === "") return "required";
  if (text.length > CAPITAL_STRUCTURE_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const size = hundredths(text);
  const [lower, upper] = ranges[field];
  return size < lower || size > upper ? "out_of_range" : undefined;
}

/** A valid field in hundredths: "5000000", "5000000.00" and "05000000" are one EBIT. */
export const capitalStructureFieldUnits = (value: string) =>
  hundredths(capitalStructureText(value));

/** A valid field as the page echoes it, to two places. */
export const capitalStructureFieldText = (value: string) =>
  fixed(capitalStructureFieldUnits(value), 2);

/** A field's bounds as the page states them, e.g. "0.01" and "999999999.99". */
export const capitalStructureFieldRange = (field: CapitalStructureField) =>
  ranges[field].map((size) => fixed(size, 2)) as [string, string];

/** Every problem of the thirteen fields, in Tab order. */
export function capitalStructureFieldIssues(
  input: Partial<CapitalStructureInput>,
): CapitalStructureFieldIssue[] {
  return capitalStructureFields.flatMap((field) => {
    const code = capitalStructureFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in hundredths; field names as on the wire. */
export type CapitalStructureUnits = Readonly<Record<CapitalStructureField, bigint>>;

/** The input in hundredths; only for input without field issues. */
export function capitalStructureUnits(input: CapitalStructureInput): CapitalStructureUnits {
  const entries = capitalStructureFields.map((field) => [
    field,
    capitalStructureFieldUnits(input[field]),
  ]);
  return Object.fromEntries(entries) as CapitalStructureUnits;
}

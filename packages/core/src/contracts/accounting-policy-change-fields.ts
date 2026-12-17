import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-69 (D1271 ②): FA-36's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-35's rules). The three profit
// differences are signed (FA-32's signed amounts), the rates run from 0 to 100.00 and the
// practicability is a choice of exactly `yes` or `no`. All six fields are always required, also
// when the change is applied prospectively. There is no whole-set rule.

/** The six fields in the page's Tab order: the change, then the rates. */
export const accountingPolicyChangeFields = [
  "practicable",
  "earlierDifference",
  "priorDifference",
  "currentDifference",
  "taxRate",
  "reserveRate",
] as const;
export type AccountingPolicyChangeField = (typeof accountingPolicyChangeFields)[number];
/** The inputs as sent: exactly the six keys, every value the typed or chosen text. */
export type AccountingPolicyChangeInput = Readonly<Record<AccountingPolicyChangeField, string>>;

/** The two answers to "is the cumulative effect practicably determinable". */
export const accountingPolicyChangePracticabilities = ["yes", "no"] as const;
export type AccountingPolicyChangePracticability =
  (typeof accountingPolicyChangePracticabilities)[number];

export type AccountingPolicyChangeFieldCode = "required" | "invalid" | "out_of_range";
export interface AccountingPolicyChangeFieldIssue {
  readonly field: AccountingPolicyChangeField;
  readonly code: AccountingPolicyChangeFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const ACCOUNTING_POLICY_CHANGE_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const accountingPolicyChangeText = (value: string) => value.trim();

/** 999,999,999.99 in cents: the size bound of each profit difference. */
export const ACCOUNTING_POLICY_CHANGE_MAX_CENTS = 99_999_999_999n;
/** 100.00% in basis points: the upper bound of both rates. */
const MAX_RATE = 10_000n;
/** A sign parses so that −0 reads as zero and a negative rate as out of range. */
const NUMBER = /^-?\d+(?:\.\d{1,2})?$/u;

type NumberField = Exclude<AccountingPolicyChangeField, "practicable">;
const isRate = (field: NumberField) => field === "taxRate" || field === "reserveRate";
const range = (field: NumberField): readonly [bigint, bigint] =>
  isRate(field)
    ? [0n, MAX_RATE]
    : [-ACCOUNTING_POLICY_CHANGE_MAX_CENTS, ACCOUNTING_POLICY_CHANGE_MAX_CENTS];

function practicabilityIssue(text: string): AccountingPolicyChangeFieldCode | undefined {
  if (text === "") return "required";
  const known = (accountingPolicyChangePracticabilities as readonly string[]).includes(text);
  return known ? undefined : "invalid";
}

function numberIssue(
  field: NumberField,
  text: string,
): AccountingPolicyChangeFieldCode | undefined {
  if (text === "") return "required";
  if (text.length > ACCOUNTING_POLICY_CHANGE_MAX_TEXT || !NUMBER.test(text)) return "invalid";
  const units = hundredths(text);
  const [low, high] = range(field);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** One field on its own: required, well formed and within its range. */
export function accountingPolicyChangeFieldIssue(
  field: AccountingPolicyChangeField,
  value: string | undefined,
): AccountingPolicyChangeFieldCode | undefined {
  if (field === "practicable") return practicabilityIssue(value ?? "");
  return numberIssue(field, accountingPolicyChangeText(value ?? ""));
}

/** A valid number field in hundredths: "700000.0", "0700000" are one value, "-0" is zero. */
export const accountingPolicyChangeFieldUnits = (value: string) =>
  hundredths(accountingPolicyChangeText(value));

/** A valid field as the page echoes it: numbers to two places, the practicability as chosen. */
export function accountingPolicyChangeFieldText(field: AccountingPolicyChangeField, value: string) {
  return field === "practicable" ? value : fixed(accountingPolicyChangeFieldUnits(value), 2);
}

/** Every problem of the six fields, in Tab order. */
export function accountingPolicyChangeFieldIssues(
  input: Partial<AccountingPolicyChangeInput>,
): AccountingPolicyChangeFieldIssue[] {
  return accountingPolicyChangeFields.flatMap((field) => {
    const code = accountingPolicyChangeFieldIssue(field, input[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input: differences in cents, rates in basis points. */
export interface AccountingPolicyChangeUnits {
  readonly practicable: boolean;
  readonly earlierDifference: bigint;
  readonly priorDifference: bigint;
  readonly currentDifference: bigint;
  readonly taxRate: bigint;
  readonly reserveRate: bigint;
}

/** The input as whole units; only for input without field issues. */
export function accountingPolicyChangeUnits(
  input: AccountingPolicyChangeInput,
): AccountingPolicyChangeUnits {
  return {
    practicable: input.practicable === "yes",
    earlierDifference: accountingPolicyChangeFieldUnits(input.earlierDifference),
    priorDifference: accountingPolicyChangeFieldUnits(input.priorDifference),
    currentDifference: accountingPolicyChangeFieldUnits(input.currentDifference),
    taxRate: accountingPolicyChangeFieldUnits(input.taxRate),
    reserveRate: accountingPolicyChangeFieldUnits(input.reserveRate),
  };
}

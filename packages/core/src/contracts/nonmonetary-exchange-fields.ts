import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-62 (D1240 ②): FA-31's field rules, shared by the page and the wire schema. Each field is
// judged on its own trimmed text of at most 20 characters (FA-30's rules); there is no
// cross-field rule. The boot is judged and sent only when a boot is paid or received.

export const nonmonetaryExchangeBases = ["yes", "no"] as const;
/** `yes`: the exchange has commercial substance and a reliably measurable fair value. */
export type NonmonetaryExchangeBasisChoice = (typeof nonmonetaryExchangeBases)[number];
export const nonmonetaryExchangeBootDirections = ["none", "paid", "received"] as const;
export type NonmonetaryExchangeBootDirection = (typeof nonmonetaryExchangeBootDirections)[number];

/** The fields every input has: the basis, C, F, the boot's direction and T. */
export interface NonmonetaryExchangeCommonInput {
  readonly fairValueBasis: NonmonetaryExchangeBasisChoice;
  readonly carryingAmount: string;
  readonly fairValue: string;
  readonly fees: string;
}
/** The inputs as sent: exactly five keys without a boot, six with one. */
export type NonmonetaryExchangeInput =
  | (NonmonetaryExchangeCommonInput & { readonly bootDirection: "none" })
  | (NonmonetaryExchangeCommonInput & {
      readonly bootDirection: "paid" | "received";
      readonly boot: string;
    });
export type NonmonetaryExchangeField = "carryingAmount" | "fairValue" | "boot" | "fees";

export type NonmonetaryExchangeFieldCode = "required" | "invalid" | "out_of_range";
export interface NonmonetaryExchangeFieldIssue {
  readonly field: NonmonetaryExchangeField;
  readonly code: NonmonetaryExchangeFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const NONMONETARY_EXCHANGE_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const nonmonetaryExchangeText = (value: string) => value.trim();

const MAX_AMOUNT = 99_999_999_999n;
/** Each field's range in cents. */
const ranges: Readonly<Record<NonmonetaryExchangeField, readonly [bigint, bigint]>> = {
  carryingAmount: [1n, MAX_AMOUNT],
  fairValue: [1n, MAX_AMOUNT],
  boot: [1n, MAX_AMOUNT],
  fees: [0n, 9_999_999_999n],
};
/** A sign parses so that −1 reads as out of range. */
const AMOUNT = /^-?\d+(?:\.\d{1,2})?$/u;

/** The amount fields shown for a direction, in Tab order. */
export function nonmonetaryExchangeFields(
  direction: NonmonetaryExchangeBootDirection,
): readonly NonmonetaryExchangeField[] {
  return direction === "none"
    ? ["carryingAmount", "fairValue", "fees"]
    : ["carryingAmount", "fairValue", "boot", "fees"];
}

/** One field on its own: required, at most 20 characters, well formed and within its range. */
export function nonmonetaryExchangeFieldIssue(
  field: NonmonetaryExchangeField,
  value: string | undefined,
): NonmonetaryExchangeFieldCode | undefined {
  const text = nonmonetaryExchangeText(value ?? "");
  if (text === "") return "required";
  if (text.length > NONMONETARY_EXCHANGE_MAX_TEXT || !AMOUNT.test(text)) return "invalid";
  const [low, high] = ranges[field];
  const cents = hundredths(text);
  return cents < low || cents > high ? "out_of_range" : undefined;
}

type Values = Partial<Record<NonmonetaryExchangeField, string>>;

/** Every problem of the shown fields, in Tab order. */
export function nonmonetaryExchangeFieldIssues(
  input: NonmonetaryExchangeInput,
): NonmonetaryExchangeFieldIssue[] {
  const values = input as Values;
  return nonmonetaryExchangeFields(input.bootDirection).flatMap((field) => {
    const code = nonmonetaryExchangeFieldIssue(field, values[field]);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in whole cents; the boot paid P and received R, at most one of them nonzero. */
export interface NonmonetaryExchangeUnits {
  readonly fairValueBasis: NonmonetaryExchangeBasisChoice;
  readonly bootDirection: NonmonetaryExchangeBootDirection;
  readonly carryingAmount: bigint;
  readonly fairValue: bigint;
  readonly bootPaid: bigint;
  readonly bootReceived: bigint;
  readonly fees: bigint;
}

const cents = (value: string) => hundredths(nonmonetaryExchangeText(value));

/** The input as cents; only for input without field issues. */
export function nonmonetaryExchangeUnits(
  input: NonmonetaryExchangeInput,
): NonmonetaryExchangeUnits {
  const boot = input.bootDirection === "none" ? 0n : cents(input.boot);
  return {
    fairValueBasis: input.fairValueBasis,
    bootDirection: input.bootDirection,
    carryingAmount: cents(input.carryingAmount),
    fairValue: cents(input.fairValue),
    bootPaid: input.bootDirection === "paid" ? boot : 0n,
    bootReceived: input.bootDirection === "received" ? boot : 0n,
    fees: cents(input.fees),
  };
}

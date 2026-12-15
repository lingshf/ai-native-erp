import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-59 (D1225 ①): FA-30's field rules, shared by the page and the wire schema. Every field of
// the chosen method is required and judged on its trimmed text of at most 20 characters; amounts
// are yuan with at most two decimals, the share count is a whole number. The other method's
// fields are never judged. The three cross-field rules are judged only when every field they
// involve is valid on its own.

export const debtRestructuringMethods = ["asset", "equity"] as const;
export type DebtRestructuringMethod = (typeof debtRestructuringMethods)[number];

/** The fields both methods share: B, A, F and T. */
export interface DebtRestructuringClaimInput {
  readonly balance: string;
  readonly allowance: string;
  readonly fairValue: string;
  readonly fees: string;
}
/** The debtor settles with inventory whose carrying amount is K. */
export interface DebtRestructuringAssetInput extends DebtRestructuringClaimInput {
  readonly method: "asset";
  readonly inventoryCarrying: string;
}
/** The debt becomes N shares of par P at fair value S each. */
export interface DebtRestructuringEquityInput extends DebtRestructuringClaimInput {
  readonly method: "equity";
  readonly shares: string;
  readonly parValue: string;
  readonly sharePrice: string;
}
/** The inputs as typed: exactly the chosen method's keys. */
export type DebtRestructuringInput = DebtRestructuringAssetInput | DebtRestructuringEquityInput;
export type DebtRestructuringField =
  | keyof DebtRestructuringClaimInput
  | "inventoryCarrying"
  | "shares"
  | "parValue"
  | "sharePrice";

export type DebtRestructuringFieldCode =
  | "required"
  | "invalid"
  | "out_of_range"
  | "allowance_over_balance"
  | "fair_value_over_balance"
  | "premium_negative";
export interface DebtRestructuringIssue {
  readonly field: DebtRestructuringField;
  readonly code: DebtRestructuringFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const DEBT_RESTRUCTURING_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const debtRestructuringText = (value: string) => value.trim();

type Kind = "amount" | "count";
type Rule = readonly [Kind, bigint, bigint];
const MAX_AMOUNT = 99_999_999_999n;
/** Each field's kind and range (amounts in cents). */
const rules: Readonly<Record<DebtRestructuringField, Rule>> = {
  balance: ["amount", 1n, MAX_AMOUNT],
  allowance: ["amount", 0n, MAX_AMOUNT],
  fairValue: ["amount", 1n, MAX_AMOUNT],
  fees: ["amount", 0n, 9_999_999_999n],
  inventoryCarrying: ["amount", 1n, MAX_AMOUNT],
  shares: ["count", 1n, 1_000_000_000n],
  parValue: ["amount", 1n, 10_000n],
  sharePrice: ["amount", 1n, 9_999_999n],
};
/** Each method's fields in Tab order. */
export const debtRestructuringFields = {
  asset: ["balance", "allowance", "fairValue", "fees", "inventoryCarrying"],
  equity: ["balance", "allowance", "fairValue", "fees", "shares", "parValue", "sharePrice"],
} as const satisfies Record<DebtRestructuringMethod, readonly DebtRestructuringField[]>;

/** A sign parses so that −1 reads as out of range; a count never has a decimal point. */
const patterns: Readonly<Record<Kind, RegExp>> = {
  amount: /^-?\d+(?:\.\d{1,2})?$/u,
  count: /^-?\d+$/u,
};
const parseUnits = (kind: Kind, text: string) =>
  kind === "amount" ? hundredths(text) : BigInt(text);

type Code = DebtRestructuringFieldCode | undefined;
type Values = Partial<Record<DebtRestructuringField, string>>;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
function ownIssue(field: DebtRestructuringField, value: string | undefined): Code {
  const [kind, low, high] = rules[field];
  const text = debtRestructuringText(value ?? "");
  if (text === "") return "required";
  if (text.length > DEBT_RESTRUCTURING_MAX_TEXT || !patterns[kind].test(text)) return "invalid";
  const units = parseUnits(kind, text);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** The field's value in units when it is valid on its own, else undefined. */
function validUnits(values: Values, field: DebtRestructuringField) {
  const value = values[field];
  if (value === undefined || ownIssue(field, value)) return undefined;
  return parseUnits(rules[field][0], debtRestructuringText(value));
}

/** `value` > `limit`, false while either is not valid on its own. */
function isOver(values: Values, field: DebtRestructuringField, limit: DebtRestructuringField) {
  const value = validUnits(values, field);
  const bound = validUnits(values, limit);
  return value !== undefined && bound !== undefined && value > bound;
}

/** The cross-field rule a field carries once it is valid on its own. */
const crossRules: Partial<Record<DebtRestructuringField, (values: Values) => Code>> = {
  allowance: (values) =>
    isOver(values, "allowance", "balance") ? "allowance_over_balance" : undefined,
  fairValue: (values) =>
    isOver(values, "fairValue", "balance") ? "fair_value_over_balance" : undefined,
  parValue: (values) => (isOver(values, "parValue", "sharePrice") ? "premium_negative" : undefined),
};

/** Every problem of the chosen method's fields, in Tab order; the other method's are ignored. */
export function debtRestructuringFieldIssues(
  input: DebtRestructuringInput,
): DebtRestructuringIssue[] {
  const values = input as Values;
  return debtRestructuringFields[input.method].flatMap((field): DebtRestructuringIssue[] => {
    const code = ownIssue(field, values[field]) ?? crossRules[field]?.(values);
    return code ? [{ field, code }] : [];
  });
}

/** A valid input in whole cents (amounts) and a whole share count. */
export type DebtRestructuringUnits =
  | {
      readonly method: "asset";
      readonly balance: bigint;
      readonly allowance: bigint;
      readonly fairValue: bigint;
      readonly fees: bigint;
      readonly inventoryCarrying: bigint;
    }
  | {
      readonly method: "equity";
      readonly balance: bigint;
      readonly allowance: bigint;
      readonly fairValue: bigint;
      readonly fees: bigint;
      readonly shares: bigint;
      readonly parValue: bigint;
      readonly sharePrice: bigint;
    };

/** The input as units; only for input without field issues. */
export function debtRestructuringUnits(input: DebtRestructuringInput): DebtRestructuringUnits {
  const values = input as Values;
  const units = Object.fromEntries(
    debtRestructuringFields[input.method].map((field) => [
      field,
      parseUnits(rules[field][0], debtRestructuringText(values[field] ?? "")),
    ]),
  );
  return { method: input.method, ...units } as DebtRestructuringUnits;
}

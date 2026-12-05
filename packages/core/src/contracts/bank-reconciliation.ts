import { z } from "zod";

// FAMA-16 (D935): the bank reconciliation statement of FA-6. A subpath export of its own (D814)
// holding the one input rule and the pure calculation: the page calculates in the browser and the
// `bankReconciliation` interpret scope recomputes on the server with the same code.
export const bankReconciliationTables = [
  "bankCreditsNotBooked",
  "bankDebitsNotBooked",
  "depositsInTransit",
  "outstandingPayments",
] as const;
export type BankReconciliationTable = (typeof bankReconciliationTables)[number];
export type BankReconciliationBalance = "bookBalance" | "bankBalance";
export interface BankReconciliationItem {
  readonly memo: string;
  /** More than 0, two places at most. */
  readonly amount: string;
}
export type BankReconciliationInputs = Readonly<
  Record<BankReconciliationBalance, string> &
    Record<BankReconciliationTable, readonly BankReconciliationItem[]>
>;
export type BankReconciliationField = BankReconciliationBalance | keyof BankReconciliationItem;

export const BANK_RECONCILIATION_MAX_ITEMS = 10;
/** The request's own cap; 11..20 items reach the calculation and are refused there (D912). */
const MAX_SENT_ITEMS = 20;
const MAX_MEMO = 40;
/** The schema's cap in UTF-16 units: room for 40 code points outside the BMP (D933 ⑦, D940 ②). */
const MAX_SENT_MEMO_UNITS = MAX_MEMO * 4;
export const BANK_RECONCILIATION_SENT_MEMO_ISSUE = "memo_over_160_utf16_units";
const BALANCE = /^-?(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const AMOUNT = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const LIMIT = "1000000000000";

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceedsLimit(value: string): boolean {
  const [integer = "", fraction = ""] = value.replace(/^-/u, "").split(".");
  if (integer.length < LIMIT.length) return false;
  return integer !== LIMIT || /[1-9]/u.test(fraction);
}

export type BankReconciliationFieldCode =
  | "invalid_memo"
  | "invalid_decimal"
  | "too_large"
  | "not_positive";
export type BankReconciliationIssueCode = BankReconciliationFieldCode | "items_out_of_range";
export interface BankReconciliationIssue {
  /** The table of an item or of an item count out of range; absent for a balance. */
  readonly table?: BankReconciliationTable;
  /** The item's row, from 1; absent for a balance and for an item count. */
  readonly row?: number;
  readonly field?: BankReconciliationField;
  readonly code: BankReconciliationIssueCode;
}

/** A memo is 1–40 code points as typed, spaces included, and not blank; repeats are fine. */
const memoIssue = (value: unknown): BankReconciliationFieldCode | undefined =>
  typeof value === "string" && value.trim() !== "" && Array.from(value).length <= MAX_MEMO
    ? undefined
    : "invalid_memo";

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function bankReconciliationFieldIssue(
  field: BankReconciliationField,
  value: unknown,
): BankReconciliationFieldCode | undefined {
  if (field === "memo") return memoIssue(value);
  const pattern = field === "amount" ? AMOUNT : BALANCE;
  if (typeof value !== "string" || !pattern.test(value)) return "invalid_decimal";
  if (exceedsLimit(value)) return "too_large";
  return field === "amount" && !/[1-9]/u.test(value) ? "not_positive" : undefined;
}

function itemIssues(table: BankReconciliationTable, items: readonly BankReconciliationItem[]) {
  return items.flatMap((item, index) =>
    (["memo", "amount"] as const).flatMap((field): BankReconciliationIssue[] => {
      const code = bankReconciliationFieldIssue(field, item[field]);
      return code ? [{ table, row: index + 1, field, code }] : [];
    }),
  );
}

/** Every field's problem, in the order of the form; item counts are not checked here. */
export function bankReconciliationFieldIssues(
  inputs: BankReconciliationInputs,
): BankReconciliationIssue[] {
  const balances = (["bookBalance", "bankBalance"] as const).flatMap((field) => {
    const code = bankReconciliationFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
  return [
    ...balances,
    ...bankReconciliationTables.flatMap((table) => itemIssues(table, inputs[table])),
  ];
}

/** The field problems, then each table's 0..10 items (`items_out_of_range` names the table). */
export function bankReconciliationIssues(
  inputs: BankReconciliationInputs,
): BankReconciliationIssue[] {
  const counts = bankReconciliationTables.flatMap((table) =>
    inputs[table].length > BANK_RECONCILIATION_MAX_ITEMS
      ? [{ table, code: "items_out_of_range" as const }]
      : [],
  );
  return [...bankReconciliationFieldIssues(inputs), ...counts];
}

const text = z.string().max(40);
/** `.length` counts UTF-16 units; Zod's `max` counts code points, so it cannot hold this cap. */
const sentMemo = z
  .string()
  .refine((memo) => memo.length <= MAX_SENT_MEMO_UNITS, BANK_RECONCILIATION_SENT_MEMO_ISSUE);
const items = z.array(z.strictObject({ memo: sentMemo, amount: text })).max(MAX_SENT_ITEMS);
/**
 * Exactly these fields, each by the rule above; an empty table is valid, and the 0..10 item count
 * is the calculation's (D935 ⑥). A `result` sent along is an unknown key and fails.
 */
export const bankReconciliationInputSchema = z
  .strictObject({
    bookBalance: text,
    bankBalance: text,
    bankCreditsNotBooked: items,
    bankDebitsNotBooked: items,
    depositsInTransit: items,
    outstandingPayments: items,
  })
  .superRefine((inputs, context) => {
    for (const { table, row = 1, field = "", code } of bankReconciliationFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: table ? [table, row - 1, field] : [field],
        message: code,
      });
  });

/** One side of the statement: its balance, what is added and taken off, and the adjusted balance. */
export interface BankReconciliationSide {
  readonly balance: string;
  readonly add: string;
  readonly less: string;
  readonly adjusted: string;
}
export interface BankReconciliationFigures {
  readonly status: "value";
  readonly book: BankReconciliationSide;
  readonly bank: BankReconciliationSide;
  readonly verdict: "balanced" | "unbalanced";
  /** The bank side's adjusted balance less the book side's; 0.00 when balanced. */
  readonly difference: string;
}
export type BankReconciliationResult =
  | BankReconciliationFigures
  | { readonly status: "invalid"; readonly issues: readonly BankReconciliationIssue[] };

/** A well-formed decimal of two places at most, in cents. */
function cents(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = value.replace(/^-/u, "").split(".");
  const amount = BigInt(integer) * 100n + BigInt(fraction.padEnd(2, "0"));
  return negative ? -amount : amount;
}

/** Cents as a decimal string of two places, without separators ("-50.00"). */
export function formatCents(amount: bigint): string {
  const absolute = amount < 0n ? -amount : amount;
  const fraction = String(absolute % 100n).padStart(2, "0");
  return `${amount < 0n ? "-" : ""}${absolute / 100n}.${fraction}`;
}

const sum = (rows: readonly BankReconciliationItem[]) =>
  rows.reduce((total, { amount }) => total + cents(amount), 0n);

function side(balance: string, add: bigint, less: bigint) {
  const adjusted = cents(balance) + add - less;
  const shown = { balance: formatCents(cents(balance)), add: formatCents(add) };
  return { adjusted, side: { ...shown, less: formatCents(less), adjusted: formatCents(adjusted) } };
}

/** Both sides adjusted in whole cents; exact and shown are the same (D935 ⑤). */
function bankReconciliationFigures(inputs: BankReconciliationInputs): BankReconciliationFigures {
  const book = side(
    inputs.bookBalance,
    sum(inputs.bankCreditsNotBooked),
    sum(inputs.bankDebitsNotBooked),
  );
  const bank = side(
    inputs.bankBalance,
    sum(inputs.depositsInTransit),
    sum(inputs.outstandingPayments),
  );
  const difference = bank.adjusted - book.adjusted;
  return {
    status: "value",
    book: book.side,
    bank: bank.side,
    verdict: difference === 0n ? "balanced" : "unbalanced",
    difference: formatCents(difference),
  };
}

/** The statement of FA-6, or the problems when an input breaks a rule. */
export function calculateBankReconciliation(
  inputs: BankReconciliationInputs,
): BankReconciliationResult {
  const issues = bankReconciliationIssues(inputs);
  return issues.length ? { status: "invalid", issues } : bankReconciliationFigures(inputs);
}

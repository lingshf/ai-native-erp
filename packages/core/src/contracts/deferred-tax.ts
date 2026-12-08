import { z } from "zod";
import { hundredths } from "./deferred-tax-exact.ts";
import {
  deferredTaxFigures,
  type DeferredTaxFigures,
  type DeferredTaxLoss,
} from "./deferred-tax-figures.ts";

// FAMA-28 (D1025): income tax expense and deferred tax (FA-11). A subpath export of its own (D814)
// holding the field rule, the whole-set rule and the pure calculation: the page calculates in the
// browser and the `deferredTax` interpret scope recomputes on the server with the same code.

export const deferredTaxItems = [
  "receivable",
  "inventory",
  "fixedAsset",
  "tradingFinancialAsset",
  "provision",
] as const;
export type DeferredTaxItem = (typeof deferredTaxItems)[number];
export const DEFERRED_TAX_MAX_ROWS = 5;

export interface DeferredTaxRowInputs {
  /** One of `deferredTaxItems`; the field rule refuses any other text. */
  readonly item: string;
  readonly openingCarrying: string;
  readonly openingTaxBase: string;
  readonly closingCarrying: string;
  readonly closingTaxBase: string;
}
export interface DeferredTaxInputs {
  /** Percent, 0.01–50.00. */
  readonly taxRate: string;
  /** Signed; a loss is negative. */
  readonly accountingProfit: string;
  readonly nonDeductibleExpenses: string;
  readonly exemptIncome: string;
  /** 1–5 rows, no item twice. */
  readonly items: readonly DeferredTaxRowInputs[];
}
export const deferredTaxWholeFields = [
  "taxRate",
  "accountingProfit",
  "nonDeductibleExpenses",
  "exemptIncome",
] as const;
export const deferredTaxAmountFields = [
  "openingCarrying",
  "openingTaxBase",
  "closingCarrying",
  "closingTaxBase",
] as const;
export type DeferredTaxWholeField = (typeof deferredTaxWholeFields)[number];
export type DeferredTaxRowField = "item" | (typeof deferredTaxAmountFields)[number];
export type DeferredTaxField = DeferredTaxWholeField | DeferredTaxRowField;

/** Each number's bounds in hundredths: 0.01–50.00 %, ±999,999,999.99 or 0–999,999,999.99. */
const AMOUNT_MAX = 99_999_999_999n;
const RATE = { min: 1n, max: 5_000n };
const bounds = (field: DeferredTaxField) => {
  if (field === "taxRate") return RATE;
  return { min: field === "accountingProfit" ? -AMOUNT_MAX : 0n, max: AMOUNT_MAX };
};
/** Any sign, at most two places; the integer part is capped so the bound check stays exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;

export type DeferredTaxFieldCode = "invalid_decimal" | "too_large" | "too_small" | "unknown_item";
export type DeferredTaxIssueCode = DeferredTaxFieldCode | "items_out_of_range" | "duplicate_item";
export interface DeferredTaxIssue {
  /** The item's row, from 1; absent for the four whole-set fields and the row count. */
  readonly row?: number;
  /** Absent for `items_out_of_range`. */
  readonly field?: DeferredTaxField;
  readonly code: DeferredTaxIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range (D900). */
export function deferredTaxFieldIssue(
  field: DeferredTaxField,
  value: unknown,
): DeferredTaxFieldCode | undefined {
  if (field === "item")
    return deferredTaxItems.some((item) => item === value) ? undefined : "unknown_item";
  if (typeof value !== "string" || !DECIMAL.test(value)) return "invalid_decimal";
  const size = hundredths(value);
  const { min, max } = bounds(field);
  if (size < min) return "too_small";
  return size > max ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form: the four whole-set fields, then each row. */
export function deferredTaxFieldIssues(inputs: DeferredTaxInputs): DeferredTaxIssue[] {
  const whole = deferredTaxWholeFields.flatMap((field): DeferredTaxIssue[] => {
    const code = deferredTaxFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
  const rows = inputs.items.flatMap((item, index) =>
    (["item", ...deferredTaxAmountFields] as const).flatMap((field): DeferredTaxIssue[] => {
      const code = deferredTaxFieldIssue(field, item[field]);
      return code ? [{ row: index + 1, field, code }] : [];
    }),
  );
  return [...whole, ...rows];
}

/** The whole-set rule (D1025): no item twice; the error sits on each repeat, not the first. */
export function deferredTaxDuplicateIssues(inputs: DeferredTaxInputs): DeferredTaxIssue[] {
  return inputs.items.flatMap(({ item }, index): DeferredTaxIssue[] =>
    inputs.items.slice(0, index).some((earlier) => earlier.item === item)
      ? [{ row: index + 1, field: "item", code: "duplicate_item" }]
      : [],
  );
}

/** The 1–5 row count first, then the field problems, then the whole-set rule. */
export function deferredTaxIssues(inputs: DeferredTaxInputs): DeferredTaxIssue[] {
  const count = inputs.items.length;
  if (count < 1 || count > DEFERRED_TAX_MAX_ROWS) return [{ code: "items_out_of_range" }];
  const issues = deferredTaxFieldIssues(inputs);
  return issues.length ? issues : deferredTaxDuplicateIssues(inputs);
}

const text = z.string().max(40);
const row = z.strictObject({
  item: text,
  openingCarrying: text,
  openingTaxBase: text,
  closingCarrying: text,
  closingTaxBase: text,
});
/** Exactly these fields, 1–5 rows, each by the rule above. A `result` sent along fails as unknown. */
export const deferredTaxInputSchema = z
  .strictObject({
    taxRate: text,
    accountingProfit: text,
    nonDeductibleExpenses: text,
    exemptIncome: text,
    items: z.array(row).min(1).max(DEFERRED_TAX_MAX_ROWS),
  })
  .superRefine((inputs, context) => {
    for (const { row: at, field = "", code } of deferredTaxFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: at === undefined ? [field] : ["items", at - 1, field],
        message: code,
      });
  });

export type DeferredTaxResult =
  | DeferredTaxFigures
  | DeferredTaxLoss
  | { readonly status: "invalid"; readonly issues: readonly DeferredTaxIssue[] };

/** FA-11's figures and journal preview, a tax loss, or the problems. */
export function calculateDeferredTax(inputs: DeferredTaxInputs): DeferredTaxResult {
  const issues = deferredTaxIssues(inputs);
  return issues.length ? { status: "invalid", issues } : deferredTaxFigures(inputs);
}

export { deferredTaxExact, deferredTaxItemKind } from "./deferred-tax-exact.ts";
export type {
  DeferredTaxItemKind,
  ExactDeferredTax,
  ExactDeferredTaxRow,
} from "./deferred-tax-exact.ts";
export { deferredTaxAccounts, deferredTaxJournal } from "./deferred-tax-figures.ts";
export type {
  DeferredTaxAccount,
  DeferredTaxBalanceRow,
  DeferredTaxDifferenceRow,
  DeferredTaxEffect,
  DeferredTaxFigures,
  DeferredTaxJournalLine,
  DeferredTaxLoss,
  DeferredTaxMovement,
} from "./deferred-tax-figures.ts";

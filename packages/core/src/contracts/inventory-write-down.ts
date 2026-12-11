import { z } from "zod";
import {
  cents,
  inventoryWriteDownFigures,
  type InventoryWriteDownFigures,
} from "./inventory-write-down-shown.ts";

// FAMA-22 (D979): the inventory write-down to the lower of cost and net realizable value (FA-9). A
// subpath export of its own (D814) holding the input rules and the pure calculation: the page
// calculates in the browser and the `inventoryWriteDown` interpret scope recomputes on the server
// with the same code.
export interface InventoryWriteDownItem {
  /** 1–40 UTF-16 units as typed, not blank. */
  readonly label: string;
  readonly cost: string;
  readonly sellingPrice: string;
  readonly costToComplete: string;
  readonly sellingCosts: string;
  readonly existingAllowance: string;
}
export interface InventoryWriteDownInputs {
  readonly items: readonly InventoryWriteDownItem[];
}
export type InventoryWriteDownField = keyof InventoryWriteDownItem;
export const inventoryWriteDownFields = [
  "label",
  "cost",
  "sellingPrice",
  "costToComplete",
  "sellingCosts",
  "existingAllowance",
] as const satisfies readonly InventoryWriteDownField[];

export const INVENTORY_WRITE_DOWN_MAX_ITEMS = 8;
/** The request's own cap; 9..16 items reach the calculation and are refused there (D912). */
const MAX_SENT_ITEMS = 16;
const MAX_LABEL = 40;
const AMOUNT = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const AMOUNT_LIMIT = "1000000000000";

/** Compared as text, never through Number (D911 ①); the pattern refuses longer integer parts. */
function exceeds(value: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < AMOUNT_LIMIT.length) return false;
  return integer !== AMOUNT_LIMIT || /[1-9]/u.test(fraction);
}

export type InventoryWriteDownFieldCode = "invalid_label" | "invalid_decimal" | "too_large";
export type InventoryWriteDownIssueCode =
  | InventoryWriteDownFieldCode
  | "allowance_exceeds_cost"
  | "items_out_of_range";
export interface InventoryWriteDownIssue {
  /** The item's row, from 1; absent for the item count. */
  readonly row?: number;
  /** Absent for `items_out_of_range`. */
  readonly field?: InventoryWriteDownField;
  readonly code: InventoryWriteDownIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function inventoryWriteDownFieldIssue(
  field: InventoryWriteDownField,
  value: unknown,
): InventoryWriteDownFieldCode | undefined {
  if (field === "label")
    return typeof value === "string" && value.trim() !== "" && value.length <= MAX_LABEL
      ? undefined
      : "invalid_label";
  if (typeof value !== "string" || !AMOUNT.test(value)) return "invalid_decimal";
  return exceeds(value) ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form; the row and count rules are not checked here. */
export function inventoryWriteDownFieldIssues(
  inputs: InventoryWriteDownInputs,
): InventoryWriteDownIssue[] {
  return inputs.items.flatMap((item, index) =>
    inventoryWriteDownFields.flatMap((field): InventoryWriteDownIssue[] => {
      const code = inventoryWriteDownFieldIssue(field, item[field]);
      return code ? [{ row: index + 1, field, code }] : [];
    }),
  );
}

/** The row rule: an item's existing allowance may not exceed its cost (D979). */
function allowanceIssues(inputs: InventoryWriteDownInputs): InventoryWriteDownIssue[] {
  return inputs.items.flatMap((item, index): InventoryWriteDownIssue[] => {
    const wellFormed = ["cost", "existingAllowance"] as const;
    if (wellFormed.some((field) => inventoryWriteDownFieldIssue(field, item[field]))) return [];
    return cents(item.existingAllowance) > cents(item.cost)
      ? [{ row: index + 1, field: "existingAllowance", code: "allowance_exceeds_cost" }]
      : [];
  });
}

/** The field problems, then the row rule and the 1..8 item count. Only the calculation runs them. */
export function inventoryWriteDownIssues(
  inputs: InventoryWriteDownInputs,
): InventoryWriteDownIssue[] {
  const count = inputs.items.length;
  const outOfRange = count < 1 || count > INVENTORY_WRITE_DOWN_MAX_ITEMS;
  const issues = [...inventoryWriteDownFieldIssues(inputs), ...allowanceIssues(inputs)];
  return outOfRange ? [...issues, { code: "items_out_of_range" }] : issues;
}

const text = z.string().max(40);
/** `.length` counts UTF-16 units; Zod's `max` counts code points, so it cannot hold this cap. */
const label = z.string().refine((value) => value.length <= MAX_LABEL, "invalid_label");
const item = z.strictObject({
  label,
  cost: text,
  sellingPrice: text,
  costToComplete: text,
  sellingCosts: text,
  existingAllowance: text,
});
/**
 * Exactly these fields, each by the rule above; the row rule and the 1..8 item count are the
 * calculation's (D979). A `result` sent along is an unknown key and fails.
 */
export const inventoryWriteDownInputSchema = z
  .strictObject({ items: z.array(item).max(MAX_SENT_ITEMS) })
  .superRefine((inputs, context) => {
    for (const { row = 1, field = "", code } of inventoryWriteDownFieldIssues(inputs))
      context.addIssue({ code: "custom", path: ["items", row - 1, field], message: code });
  });

export type InventoryWriteDownResult =
  | InventoryWriteDownFigures
  | { readonly status: "invalid"; readonly issues: readonly InventoryWriteDownIssue[] };

/** FA-9's write-down, item by item, or the problems when an input breaks a rule. */
export function calculateInventoryWriteDown(
  inputs: InventoryWriteDownInputs,
): InventoryWriteDownResult {
  const issues = inventoryWriteDownIssues(inputs);
  return issues.length ? { status: "invalid", issues } : inventoryWriteDownFigures(inputs);
}

/**
 * AUDIT-03 (D1145 ②): whether FA-9 may say nothing is adjusted this period, read from the
 * adjustments' directions. Allowances are provided and reversed item by item, so a zero net
 * total is not "no adjustment". The page and the ✦ answer both read it:
 * - `noItemAdjusted` → `writeDown.journalNone`, and the ✦ "本期无需调整" / "nothing is adjusted";
 * - `netOffset` (the totals are not adjusted but some item is) → the ✦ sentence that provisions
 *   and reversals offset and each item still needs its entry; the page lists the entries.
 */
export interface InventoryWriteDownClaims {
  readonly noItemAdjusted: boolean;
  readonly netOffset: boolean;
}

export function inventoryWriteDownClaims({
  items,
  totals,
}: Pick<InventoryWriteDownFigures, "items" | "totals">): InventoryWriteDownClaims {
  const noItemAdjusted = items.every((item) => item.adjustment.direction === "none");
  return {
    noItemAdjusted,
    netOffset: !noItemAdjusted && totals.adjustment.direction === "none",
  };
}

/**
 * AUDIT-05 (D1152, FA9-1): how the aggregate shortfall S compares with the item-by-item required
 * allowance R, in cents. Only the ✦ answer reads it, so it is kept apart from
 * `inventoryWriteDownClaims`, which the page reads:
 * - `aggregateVsItemised` `less` → ✦ "按总额比较差额只有 S 元" / "a shortfall of only S";
 * - `equal` → ✦ "与逐项比较的应有准备相同" / "the same shortfall, S, as the items", no "only";
 * - `greater` (a negative net realizable value) → ✦ "大于逐项应有准备 R 元" / "more than the R
 *   the items require", no "only".
 * The outbound instruction makes no such comparison.
 * AUDIT-10 (D1159, FA9-2): `noWriteDown` (the total required and existing allowances are both 0
 * in cents) → inside the ✦ `noItemAdjusted` branch, "没有应计提的存货跌价准备，也没有已有准备" /
 * "No inventory write-down allowance is required and none is held"; it says nothing of net
 * realizable value against cost, since a zero-cost item needs no allowance whatever its value.
 */
export interface InventoryWriteDownAnswerClaims {
  readonly aggregateVsItemised: "less" | "equal" | "greater";
  readonly noWriteDown: boolean;
}

export function inventoryWriteDownAnswerClaims({
  aggregateShortfall,
  totals,
}: Pick<
  InventoryWriteDownFigures,
  "aggregateShortfall" | "totals"
>): InventoryWriteDownAnswerClaims {
  const shortfall = cents(aggregateShortfall);
  const required = cents(totals.requiredAllowance);
  const aggregateVsItemised =
    shortfall < required ? "less" : shortfall === required ? "equal" : "greater";
  const noWriteDown = required === 0n && cents(totals.existingAllowance) === 0n;
  return { aggregateVsItemised, noWriteDown };
}

export { inventoryWriteDownJournal } from "./inventory-write-down-shown.ts";
export type {
  InventoryWriteDownAdjustment,
  InventoryWriteDownFigures,
  InventoryWriteDownItemShown,
  InventoryWriteDownJournalLine,
  InventoryWriteDownTotals,
} from "./inventory-write-down-shown.ts";

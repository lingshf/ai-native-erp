import { z } from "zod";
import {
  inventoryCostingFigures,
  type InventoryCostingFigures,
} from "./inventory-costing-shown.ts";

// FAMA-20 (D958): the cost of inventory issued by three methods side by side (FA-8). A subpath
// export of its own (D814) holding the input rules and the pure calculation: the page calculates in
// the browser and the `inventoryCosting` interpret scope recomputes on the server with the same code.
export type InventoryMovementKind = "purchase" | "issue";
export interface InventoryMovement {
  /** A date or a note: 1–20 UTF-16 units as typed, not blank. */
  readonly label: string;
  readonly kind: InventoryMovementKind;
  /** A whole number of units, 1 or more. */
  readonly quantity: string;
  /** A purchase's unit cost; an issue's is the empty string. */
  readonly unitCost: string;
}
export interface InventoryCostingInputs {
  readonly openingQuantity: string;
  readonly openingUnitCost: string;
  /** In the order they happened. */
  readonly movements: readonly InventoryMovement[];
  readonly salesRevenue: string;
}
type OpeningField = "openingQuantity" | "openingUnitCost" | "salesRevenue";
export type InventoryCostingField = OpeningField | keyof InventoryMovement;

export const INVENTORY_COSTING_MAX_MOVEMENTS = 20;
/** The request's own cap; 21..40 movements reach the calculation and are refused there (D935 ⑥). */
const MAX_SENT_MOVEMENTS = 40;
const MAX_LABEL = 20;
const movementKinds: readonly string[] = ["purchase", "issue"] satisfies InventoryMovementKind[];

const amount = { pattern: /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u, limit: "1000000000000" };
/** Each numeric field's shape and upper bound (D958); quantities are whole numbers. */
const rules = {
  openingQuantity: { pattern: /^(?:0|[1-9]\d{0,9})$/u, limit: "1000000000" },
  quantity: { pattern: /^[1-9]\d{0,9}$/u, limit: "1000000000" },
  openingUnitCost: amount,
  unitCost: amount,
  salesRevenue: amount,
} as const;

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type InventoryCostingFieldCode =
  | "invalid_label"
  | "invalid_kind"
  | "invalid_quantity"
  | "invalid_decimal"
  | "too_large"
  | "unit_cost_on_issue";
export type InventoryCostingIssueCode =
  | InventoryCostingFieldCode
  | "movements_out_of_range"
  | "insufficient_stock";
export interface InventoryCostingIssue {
  /** The movement's row, from 1; absent for the opening fields, the revenue and the row count. */
  readonly row?: number;
  /** Absent for the whole-set problems. */
  readonly field?: InventoryCostingField;
  readonly code: InventoryCostingIssueCode;
}

const labelIssue = (value: unknown): InventoryCostingFieldCode | undefined =>
  typeof value === "string" && value.trim() !== "" && value.length <= MAX_LABEL
    ? undefined
    : "invalid_label";

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function inventoryCostingFieldIssue(
  field: Exclude<InventoryCostingField, "kind">,
  value: unknown,
): InventoryCostingFieldCode | undefined {
  if (field === "label") return labelIssue(value);
  const rule = rules[field];
  if (typeof value !== "string" || !rule.pattern.test(value))
    return field.endsWith("uantity") ? "invalid_quantity" : "invalid_decimal";
  return exceeds(value, rule.limit) ? "too_large" : undefined;
}

/** One movement's problems by field: an issue carries no unit cost, a purchase needs one. */
function movementIssues(movement: InventoryMovement): [keyof InventoryMovement, string][] {
  const issues: [keyof InventoryMovement, string | undefined][] = [
    ["label", inventoryCostingFieldIssue("label", movement.label)],
    ["kind", movementKinds.includes(movement.kind) ? undefined : "invalid_kind"],
    ["quantity", inventoryCostingFieldIssue("quantity", movement.quantity)],
    [
      "unitCost",
      movement.kind === "issue"
        ? movement.unitCost === ""
          ? undefined
          : "unit_cost_on_issue"
        : inventoryCostingFieldIssue("unitCost", movement.unitCost),
    ],
  ];
  return issues.filter((issue): issue is [keyof InventoryMovement, string] => !!issue[1]);
}

/** Every field's problem, in the order of the form; the row count and the stock are not checked. */
export function inventoryCostingFieldIssues(
  inputs: InventoryCostingInputs,
): InventoryCostingIssue[] {
  const fieldIssue = (field: OpeningField): InventoryCostingIssue[] => {
    const code = inventoryCostingFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  };
  const rows = inputs.movements.flatMap((movement, index) =>
    movementIssues(movement).map(([field, code]) => ({
      row: index + 1,
      field,
      code: code as InventoryCostingFieldCode,
    })),
  );
  return [
    ...fieldIssue("openingQuantity"),
    ...fieldIssue("openingUnitCost"),
    ...rows,
    ...fieldIssue("salesRevenue"),
  ];
}

/** The first row that issues more than is in stock at that point, or undefined. */
function shortRow({ openingQuantity, movements }: InventoryCostingInputs): number | undefined {
  let stock = BigInt(openingQuantity);
  for (const [index, { kind, quantity }] of movements.entries()) {
    stock += kind === "purchase" ? BigInt(quantity) : -BigInt(quantity);
    if (stock < 0n) return index + 1;
  }
  return undefined;
}

/**
 * The field problems, then the whole-set rules: 1..20 movements, and no issue beyond the stock at
 * its point (only once every quantity is well-formed). Only the calculation runs them.
 */
export function inventoryCostingIssues(inputs: InventoryCostingInputs): InventoryCostingIssue[] {
  const fields = inventoryCostingFieldIssues(inputs);
  const count = inputs.movements.length;
  const wholeSet: InventoryCostingIssue[] = [];
  if (count < 1 || count > INVENTORY_COSTING_MAX_MOVEMENTS)
    wholeSet.push({ code: "movements_out_of_range" });
  const short = fields.length ? undefined : shortRow(inputs);
  if (short !== undefined) wholeSet.push({ row: short, code: "insufficient_stock" });
  return [...fields, ...wholeSet];
}

const text = z.string().max(40);
/** `.length` counts UTF-16 units; Zod's `max` counts code points, so it cannot hold this cap. */
const label = z.string().refine((value) => value.length <= MAX_LABEL, "invalid_label");
const movement = z.strictObject({
  label,
  kind: z.enum(["purchase", "issue"]),
  quantity: text,
  unitCost: text,
});
/**
 * Exactly these fields, each by the rule above; the 1..20 row count and the stock are the
 * calculation's (D958). A `result` sent along is an unknown key and fails.
 */
export const inventoryCostingInputSchema = z
  .strictObject({
    openingQuantity: text,
    openingUnitCost: text,
    movements: z.array(movement).max(MAX_SENT_MOVEMENTS),
    salesRevenue: text,
  })
  .superRefine((inputs, context) => {
    for (const { row, field = "", code } of inventoryCostingFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: row === undefined ? [field] : ["movements", row - 1, field],
        message: code,
      });
  });

export type InventoryCostingResult =
  | InventoryCostingFigures
  | { readonly status: "invalid"; readonly issues: readonly InventoryCostingIssue[] };

/** FA-8's three methods side by side, or the problems when an input breaks a rule. */
export function calculateInventoryCosting(inputs: InventoryCostingInputs): InventoryCostingResult {
  const issues = inventoryCostingIssues(inputs);
  return issues.length ? { status: "invalid", issues } : inventoryCostingFigures(inputs);
}

export const inventoryCostingMethods = ["fifo", "weightedAverage", "movingAverage"] as const;
export type InventoryCostingMethod = (typeof inventoryCostingMethods)[number];
export type InventoryCostingRank = "lowest" | "highest";

/**
 * AUDIT-03 (D1145): what FA-8 may say about the order of the three costs of goods sold, compared
 * exactly in cents. The page and the ✦ answer both read it:
 * - `pageRanks` → `costing.lowest` / `costing.highest` beside each method; ties are all marked,
 *   nothing is marked when the three are equal;
 * - `fifoPosition` → the ✦ `rankSentence`: first in, first out is the only lowest, the only
 *   highest, or neither.
 * Neither field follows from the other: when first in, first out ties the weighted average for
 * the lowest, the page marks both lowest while the ✦ answer says neither.
 * AUDIT-10 (D1159, FA8-1): `noneIssued` (`issuedQuantity` is exactly the integer string "0") →
 * the claims instruction and the ✦ answer say the three costs are equal because all are 0.00;
 * the page does not read it.
 */
export interface InventoryCostingClaims {
  readonly pageRanks: Partial<Record<InventoryCostingMethod, InventoryCostingRank>>;
  readonly fifoPosition: "uniqueLowest" | "uniqueHighest" | "neither";
  readonly noneIssued: boolean;
}

const cents = (amount: string) => BigInt(amount.replace(".", ""));

export function inventoryCostingClaims(
  result: Pick<InventoryCostingFigures, InventoryCostingMethod | "issuedQuantity">,
): InventoryCostingClaims {
  const costs = inventoryCostingMethods.map((method) => cents(result[method].costOfGoodsSold));
  const fifo = cents(result.fifo.costOfGoodsSold);
  const others = costs.slice(1);
  // Bigints have no Math.min; the sign of the difference orders them.
  const [low, , high] = [...costs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const pageRanks: Partial<Record<InventoryCostingMethod, InventoryCostingRank>> = {};
  if (low !== high)
    for (const [at, method] of inventoryCostingMethods.entries()) {
      if (costs[at] === low) pageRanks[method] = "lowest";
      if (costs[at] === high) pageRanks[method] = "highest";
    }
  const fifoPosition = others.every((cost) => fifo < cost)
    ? "uniqueLowest"
    : others.every((cost) => fifo > cost)
      ? "uniqueHighest"
      : "neither";
  return { pageRanks, fifoPosition, noneIssued: result.issuedQuantity === "0" };
}

export type {
  InventoryCostingFigures,
  InventoryFifoIssue,
  InventoryMethodFigures,
  InventoryMovingIssue,
} from "./inventory-costing-shown.ts";
export { inventoryCostingExact, type InventoryCostingExact } from "./inventory-costing-shown.ts";

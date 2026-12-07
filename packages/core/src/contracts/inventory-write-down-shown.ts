import type { InventoryWriteDownInputs, InventoryWriteDownItem } from "./inventory-write-down.ts";
import { fixed } from "./exact-decimal.ts";

// FAMA-22 (D979): the figures of FA-9. Every input has at most two places and every step adds,
// subtracts or takes the larger or smaller, so whole cents are exact and nothing is rounded; the
// exact and the shown layers are the same.

/** A well-formed amount of at most two places as whole cents. */
export function cents(value: string): bigint {
  const [integer = "0", fraction = ""] = value.split(".");
  return BigInt(integer + fraction.padEnd(2, "0"));
}
/** Two places, no separators. */
const money = (value: bigint) => fixed(value, 2);
const max = (a: bigint, b: bigint) => (a > b ? a : b);
const min = (a: bigint, b: bigint) => (a < b ? a : b);

export interface InventoryWriteDownAdjustment {
  readonly direction: "provision" | "reversal" | "none";
  /** Never negative: a reversal shows its size. */
  readonly amount: string;
}
/** One item's figures; keys and order fixed by the task book (FAMA-22 `result`). */
export interface InventoryWriteDownItemShown {
  readonly label: string;
  readonly cost: string;
  readonly netRealizableValue: string;
  readonly requiredAllowance: string;
  readonly existingAllowance: string;
  readonly adjustment: InventoryWriteDownAdjustment;
  readonly carryingAmount: string;
  /** The write-down stops at cost because the net realizable value is below zero. */
  readonly nrvBelowZero: boolean;
}
export interface InventoryWriteDownTotals {
  readonly cost: string;
  readonly netRealizableValue: string;
  readonly requiredAllowance: string;
  readonly existingAllowance: string;
  readonly adjustment: InventoryWriteDownAdjustment;
  readonly carryingAmount: string;
}
export interface InventoryWriteDownFigures {
  readonly status: "value";
  readonly items: readonly InventoryWriteDownItemShown[];
  readonly totals: InventoryWriteDownTotals;
  /** Total cost less total net realizable value, not below zero: the offset the rule forbids. */
  readonly aggregateShortfall: string;
}

/** One item in cents, before it is shown. */
interface ItemCents {
  readonly cost: bigint;
  readonly netRealizableValue: bigint;
  readonly requiredAllowance: bigint;
  readonly existingAllowance: bigint;
}

function adjustmentOf(required: bigint, existing: bigint): InventoryWriteDownAdjustment {
  const change = required - existing;
  if (change === 0n) return { direction: "none", amount: money(0n) };
  if (change > 0n) return { direction: "provision", amount: money(change) };
  return { direction: "reversal", amount: money(-change) };
}

/** Net realizable value, then the allowance the item needs: at most its cost (D979). */
function itemCents(item: InventoryWriteDownItem): ItemCents {
  const cost = cents(item.cost);
  const netRealizableValue =
    cents(item.sellingPrice) - cents(item.costToComplete) - cents(item.sellingCosts);
  return {
    cost,
    netRealizableValue,
    requiredAllowance: min(cost, max(0n, cost - netRealizableValue)),
    existingAllowance: cents(item.existingAllowance),
  };
}

/** One item's figures, compared on its own and never offset against another (D979). */
export function inventoryWriteDownItem(item: InventoryWriteDownItem): InventoryWriteDownItemShown {
  const figures = itemCents(item);
  return {
    label: item.label,
    cost: money(figures.cost),
    netRealizableValue: money(figures.netRealizableValue),
    requiredAllowance: money(figures.requiredAllowance),
    existingAllowance: money(figures.existingAllowance),
    adjustment: adjustmentOf(figures.requiredAllowance, figures.existingAllowance),
    carryingAmount: money(figures.cost - figures.requiredAllowance),
    nrvBelowZero: figures.netRealizableValue < 0n,
  };
}

/** Each column summed over the items; the total adjustment is required less existing. */
function sumCents(items: readonly ItemCents[]): ItemCents {
  const total = (key: keyof ItemCents) => items.reduce((sum, item) => sum + item[key], 0n);
  return {
    cost: total("cost"),
    netRealizableValue: total("netRealizableValue"),
    requiredAllowance: total("requiredAllowance"),
    existingAllowance: total("existingAllowance"),
  };
}

/** The totals and the aggregate comparison shown beside them only as a contrast. */
export function inventoryWriteDownTotals(
  items: readonly InventoryWriteDownItem[],
): Pick<InventoryWriteDownFigures, "totals" | "aggregateShortfall"> {
  const sum = sumCents(items.map(itemCents));
  return {
    totals: {
      cost: money(sum.cost),
      netRealizableValue: money(sum.netRealizableValue),
      requiredAllowance: money(sum.requiredAllowance),
      existingAllowance: money(sum.existingAllowance),
      adjustment: adjustmentOf(sum.requiredAllowance, sum.existingAllowance),
      carryingAmount: money(sum.cost - sum.requiredAllowance),
    },
    aggregateShortfall: money(max(0n, sum.cost - sum.netRealizableValue)),
  };
}

/** One preview line: account names only, never read from a company's chart (D979). */
export interface InventoryWriteDownJournalLine {
  readonly label: string;
  readonly debit: "资产减值损失" | "存货跌价准备";
  readonly credit: "资产减值损失" | "存货跌价准备";
  readonly amount: string;
}

/** A line for each item that provides or reverses; a reversal swaps the two accounts. */
export function inventoryWriteDownJournal(
  items: readonly InventoryWriteDownItemShown[],
): InventoryWriteDownJournalLine[] {
  return items.flatMap(({ label, adjustment }): InventoryWriteDownJournalLine[] => {
    if (adjustment.direction === "none") return [];
    const provision = adjustment.direction === "provision";
    const [debit, credit] = provision
      ? (["资产减值损失", "存货跌价准备"] as const)
      : (["存货跌价准备", "资产减值损失"] as const);
    return [{ label, debit, credit, amount: adjustment.amount }];
  });
}

/** Every figure of FA-9 for well-formed inputs. */
export function inventoryWriteDownFigures(
  inputs: InventoryWriteDownInputs,
): InventoryWriteDownFigures {
  return {
    status: "value",
    items: inputs.items.map(inventoryWriteDownItem),
    ...inventoryWriteDownTotals(inputs.items),
  };
}

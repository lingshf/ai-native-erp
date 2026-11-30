import {
  type FifoConsumption,
  FifoInputError,
  type FifoInvalidRule,
  type FifoLayer,
  consume,
} from "./inventory-fifo.ts";
import { halfUp } from "./trade-calculation-values.ts";

/**
 * Cost of inventory returns (inventory design §15.2 D697, §15.3 D698).
 * Pure functions: business limits come back as result types; only malformed input throws.
 */

export const INVENTORY_RETURN_LAYER_SHORT = "INVENTORY_RETURN_LAYER_SHORT";
export const SALES_RETURN_OVER_ISSUED = "SALES_RETURN_OVER_ISSUED";

export type PurchaseReturnCostResult =
  | { readonly ok: true; readonly costMinor: number }
  | {
      readonly ok: false;
      readonly code: typeof INVENTORY_RETURN_LAYER_SHORT;
      readonly availableMicros: number;
      readonly requiredMicros: number;
    };

/** What one sales return takes back from one consumption of the original issue. */
export interface SalesReturnPart {
  readonly layerSequence: number;
  readonly quantityMicros: number;
  readonly costMinor: number;
}

/** One `sales_return` movement: every part whose consumption used this inventory account. */
export interface SalesReturnLine {
  readonly inventoryAccount: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
  readonly parts: readonly SalesReturnPart[];
}

export type SalesReturnPlanResult =
  | { readonly ok: true; readonly lines: readonly SalesReturnLine[] }
  | {
      readonly ok: false;
      readonly code: typeof SALES_RETURN_OVER_ISSUED;
      readonly issuedMicros: number;
      readonly requiredMicros: number;
    };

/**
 * Purchase return (D697): takes the quantity from the one layer the source invoice line
 * received into, with the D650 in-layer rule. A layer with too little left is reported, not
 * topped up from other layers.
 */
export function purchaseReturnCost(
  layer: FifoLayer,
  quantityMicros: number,
): PurchaseReturnCostResult {
  const taken = consume([layer], quantityMicros);
  if (taken.ok) return { ok: true, costMinor: taken.issue.costMinor };
  return {
    ok: false,
    code: INVENTORY_RETURN_LAYER_SHORT,
    availableMicros: taken.availableMicros,
    requiredMicros: taken.requiredMicros,
  };
}

/**
 * Sales return (D698): allocates returns to the original issue's consumptions newest layer
 * first. Each consumption's returned cost is a cumulative quota, so this return's cost is
 * `quota(after) − quota(before)` and depends only on the cumulative quantity returned.
 */
export function salesReturnPlan(
  consumptions: readonly FifoConsumption[],
  previousReturnedMicros: number,
  quantityMicros: number,
): SalesReturnPlanResult {
  requireReturnInput(consumptions, previousReturnedMicros, quantityMicros);
  const issuedMicros = consumptions.reduce((total, item) => total + item.quantityMicros, 0);
  const returnedMicros = previousReturnedMicros + quantityMicros;
  if (returnedMicros > issuedMicros) {
    return {
      ok: false,
      code: SALES_RETURN_OVER_ISSUED,
      issuedMicros,
      requiredMicros: returnedMicros,
    };
  }
  const parts = newestFirst(consumptions).flatMap((slice) =>
    returnPart(slice, previousReturnedMicros, returnedMicros),
  );
  return { ok: true, lines: linesByAccount(parts) };
}

interface ConsumptionSlice {
  readonly consumption: FifoConsumption;
  /** Quantity of the newer consumptions, which are returned before this one starts. */
  readonly returnedBeforeMicros: number;
}

interface AccountPart extends SalesReturnPart {
  readonly inventoryAccount: string;
}

function newestFirst(consumptions: readonly FifoConsumption[]): ConsumptionSlice[] {
  const ordered = [...consumptions].sort((left, right) => right.layerSequence - left.layerSequence);
  let returnedBeforeMicros = 0;
  return ordered.map((consumption) => {
    const slice = { consumption, returnedBeforeMicros };
    returnedBeforeMicros += consumption.quantityMicros;
    return slice;
  });
}

/** The slice's share of this return; empty when the return does not reach the slice. */
function returnPart(
  slice: ConsumptionSlice,
  previousReturnedMicros: number,
  returnedMicros: number,
): AccountPart[] {
  const { consumption } = slice;
  const before = returnedFromSlice(slice, previousReturnedMicros);
  const after = returnedFromSlice(slice, returnedMicros);
  if (after === before) return [];
  return [
    {
      inventoryAccount: consumption.inventoryAccount,
      layerSequence: consumption.layerSequence,
      quantityMicros: after - before,
      costMinor: quotaCost(consumption, after) - quotaCost(consumption, before),
    },
  ];
}

function returnedFromSlice(slice: ConsumptionSlice, totalReturnedMicros: number): number {
  const reaching = totalReturnedMicros - slice.returnedBeforeMicros;
  return Math.min(slice.consumption.quantityMicros, Math.max(0, reaching));
}

/** `round_half_up(cost × returned / quantity)`; returning everything yields exactly the cost. */
function quotaCost(consumption: FifoConsumption, returnedMicros: number): number {
  const exact = BigInt(consumption.costMinor) * BigInt(returnedMicros);
  return Number(halfUp(exact, BigInt(consumption.quantityMicros)));
}

/** Groups parts by account in allocation order; each account becomes one movement. */
function linesByAccount(parts: readonly AccountPart[]): SalesReturnLine[] {
  const lines = new Map<string, SalesReturnLine>();
  for (const { inventoryAccount, ...part } of parts) {
    const line = lines.get(inventoryAccount);
    lines.set(inventoryAccount, {
      inventoryAccount,
      quantityMicros: (line?.quantityMicros ?? 0) + part.quantityMicros,
      costMinor: (line?.costMinor ?? 0) + part.costMinor,
      parts: [...(line?.parts ?? []), part],
    });
  }
  return [...lines.values()];
}

/** Contract validation rejects these first; the assertions only guard the pure function. */
function requireReturnInput(
  consumptions: readonly FifoConsumption[],
  previousReturnedMicros: number,
  quantityMicros: number,
): void {
  assert(isWhole(quantityMicros) && quantityMicros > 0, "quantity");
  assert(isWhole(previousReturnedMicros), "quantity");
  for (const consumption of consumptions) {
    assert(isWhole(consumption.quantityMicros) && consumption.quantityMicros > 0, "quantity");
    assert(isWhole(consumption.costMinor), "cost");
  }
}

function isWhole(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function assert(condition: boolean, rule: FifoInvalidRule): void {
  if (!condition) throw new FifoInputError(rule);
}

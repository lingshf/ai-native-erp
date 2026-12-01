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
 *
 * `consumptions` must be in ascending `layerSequence`, the order FIFO issues and storage reads
 * produce; the plan walks them once from the end, so it is linear in their number.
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
  return {
    ok: true,
    lines: allocateNewestFirst(consumptions, previousReturnedMicros, returnedMicros),
  };
}

interface AccountLine {
  readonly inventoryAccount: string;
  quantityMicros: number;
  costMinor: number;
  readonly parts: SalesReturnPart[];
}

/** One pass from the newest consumption; `newerMicros` is what newer layers absorb first. */
function allocateNewestFirst(
  consumptions: readonly FifoConsumption[],
  previousReturnedMicros: number,
  returnedMicros: number,
): SalesReturnLine[] {
  const lines = new Map<string, AccountLine>();
  consumptions.reduceRight((newerMicros, consumption) => {
    const before = returnedFrom(consumption, previousReturnedMicros - newerMicros);
    const after = returnedFrom(consumption, returnedMicros - newerMicros);
    if (after > before) addPart(lines, consumption, before, after);
    return newerMicros + consumption.quantityMicros;
  }, 0);
  return [...lines.values()];
}

/** How much of the consumption a cumulative return reaching `reachingMicros` into it covers. */
function returnedFrom(consumption: FifoConsumption, reachingMicros: number): number {
  return Math.min(consumption.quantityMicros, Math.max(0, reachingMicros));
}

/** Appends this return's share of one consumption to its account's line, in allocation order. */
function addPart(
  lines: Map<string, AccountLine>,
  consumption: FifoConsumption,
  beforeMicros: number,
  afterMicros: number,
): void {
  const { inventoryAccount, layerSequence } = consumption;
  const part = {
    layerSequence,
    quantityMicros: afterMicros - beforeMicros,
    costMinor: quotaCost(consumption, afterMicros) - quotaCost(consumption, beforeMicros),
  };
  const line = lines.get(inventoryAccount) ?? {
    inventoryAccount,
    quantityMicros: 0,
    costMinor: 0,
    parts: [],
  };
  line.quantityMicros += part.quantityMicros;
  line.costMinor += part.costMinor;
  line.parts.push(part);
  lines.set(inventoryAccount, line);
}

/** `round_half_up(cost × returned / quantity)`; returning everything yields exactly the cost. */
function quotaCost(consumption: FifoConsumption, returnedMicros: number): number {
  const exact = BigInt(consumption.costMinor) * BigInt(returnedMicros);
  return Number(halfUp(exact, BigInt(consumption.quantityMicros)));
}

/** Contract validation rejects these first; the assertions only guard the pure function. */
function requireReturnInput(
  consumptions: readonly FifoConsumption[],
  previousReturnedMicros: number,
  quantityMicros: number,
): void {
  assert(isWhole(quantityMicros) && quantityMicros > 0, "quantity");
  assert(isWhole(previousReturnedMicros), "quantity");
  let previousSequence = Number.NEGATIVE_INFINITY;
  for (const consumption of consumptions) {
    assert(Number.isSafeInteger(consumption.layerSequence), "sequence");
    assert(consumption.layerSequence > previousSequence, "sequence-order");
    assert(isWhole(consumption.quantityMicros) && consumption.quantityMicros > 0, "quantity");
    assert(isWhole(consumption.costMinor), "cost");
    previousSequence = consumption.layerSequence;
  }
}

function isWhole(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function assert(condition: boolean, rule: FifoInvalidRule): void {
  if (!condition) throw new FifoInputError(rule);
}

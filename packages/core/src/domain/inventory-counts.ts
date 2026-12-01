import {
  type FifoConsumeResult,
  FifoInputError,
  type FifoInvalidRule,
  type FifoLayer,
  consume,
} from "./inventory-fifo.ts";
import { checkedMinor } from "./index.ts";
import { halfUp } from "./trade-calculation-values.ts";

/**
 * Stocktake rules (inventory design §16: D751 states, D754 shortage cost, D755 surplus cost).
 * Pure functions: no clock, no storage; business outcomes come back as result types and only
 * malformed input (which contract validation rejects first) throws `FifoInputError`.
 */

export type CountDifference =
  | { readonly kind: "surplus"; readonly quantityMicros: number }
  | { readonly kind: "shortage"; readonly quantityMicros: number }
  | { readonly kind: "none"; readonly quantityMicros: 0 };

/** The layer a surplus takes its unit cost from: the product's highest-sequence layer, even if emptied. */
export type LatestLayer = Pick<
  FifoLayer,
  "sequence" | "originalQuantityMicros" | "originalCostMinor"
>;

export interface SurplusCostInput {
  readonly quantityMicros: number;
  /** Total cost of the surplus line in minor units; `0` is an explicit worthless surplus. */
  readonly manualCostMinor: number | null;
  readonly latestLayer: LatestLayer | null;
}

export type SurplusCost =
  | { readonly missing: false; readonly costMinor: number; readonly source: "manual" }
  | {
      readonly missing: false;
      readonly costMinor: number;
      readonly source: "latestLayer";
      readonly layerSequence: number;
    }
  | { readonly missing: true };

export const COUNT_STATES = ["draft", "submitted", "posted", "rejected", "cancelled"] as const;
export const COUNT_ACTIONS = ["submit", "approve", "reject", "cancel"] as const;
export type CountState = (typeof COUNT_STATES)[number];
export type CountAction = (typeof COUNT_ACTIONS)[number];

export interface InvalidCountTransition {
  readonly invalid: true;
  readonly state: CountState;
  readonly action: CountAction;
}

/** The only legal moves (D751); every other state × action pair is invalid. */
const TRANSITIONS: Readonly<Record<CountState, Partial<Record<CountAction, CountState>>>> = {
  draft: { submit: "submitted" },
  submitted: { approve: "posted", reject: "rejected" },
  posted: { cancel: "cancelled" },
  rejected: {},
  cancelled: {},
};

/** Counted minus book: positive is a surplus, negative a shortage (§16.3). */
export function countDifference(bookMicros: number, countedMicros: number): CountDifference {
  assert(isWhole(bookMicros) && isWhole(countedMicros), "quantity");
  if (countedMicros > bookMicros) {
    return { kind: "surplus", quantityMicros: countedMicros - bookMicros };
  }
  if (countedMicros < bookMicros) {
    return { kind: "shortage", quantityMicros: bookMicros - countedMicros };
  }
  return { kind: "none", quantityMicros: 0 };
}

/** D754: a shortage is an ordinary FIFO issue, so it is exactly `consume` and nothing else. */
export function shortagePlan(
  layers: readonly FifoLayer[],
  quantityMicros: number,
): FifoConsumeResult {
  return consume(layers, quantityMicros);
}

/**
 * D755: manual cost first (explicit 0 allowed); otherwise the latest layer's original unit cost
 * × quantity, rounded half-up (D650, the same `halfUp` FIFO uses); with neither, `missing`.
 */
export function surplusCost(input: SurplusCostInput): SurplusCost {
  const { quantityMicros, manualCostMinor, latestLayer } = input;
  assert(isWhole(quantityMicros) && quantityMicros > 0, "quantity");
  if (manualCostMinor !== null) {
    assert(isWhole(manualCostMinor), "cost");
    return { missing: false, costMinor: manualCostMinor, source: "manual" };
  }
  if (latestLayer === null) return { missing: true };
  assert(
    isWhole(latestLayer.originalQuantityMicros) && latestLayer.originalQuantityMicros > 0,
    "layer",
  );
  assert(isWhole(latestLayer.originalCostMinor), "cost");
  const exact = BigInt(latestLayer.originalCostMinor) * BigInt(quantityMicros);
  // A cost past 2^53 is rejected with DomainError("OVERFLOW"), like FIFO totals.
  return {
    missing: false,
    costMinor: checkedMinor(halfUp(exact, BigInt(latestLayer.originalQuantityMicros)), 0),
    source: "latestLayer",
    layerSequence: latestLayer.sequence,
  };
}

/** The system's single check of count state transitions (D751). */
export function nextCountState(
  state: CountState,
  action: CountAction,
): CountState | InvalidCountTransition {
  return TRANSITIONS[state]?.[action] ?? { invalid: true, state, action };
}

function isWhole(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function assert(condition: boolean, rule: FifoInvalidRule): void {
  if (!condition) throw new FifoInputError(rule);
}

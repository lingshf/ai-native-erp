import { DomainError } from "./index.ts";
import { halfUp } from "./trade-calculation-values.ts";

/**
 * FIFO cost layers for one company × stock product (inventory design §4, D643, D650).
 * Pure functions: inputs are never mutated; every result is a new array.
 */

export const INSUFFICIENT_STOCK = "INSUFFICIENT_STOCK";

export type FifoInvalidRule =
  | "quantity"
  | "cost"
  | "sequence"
  | "sequence-order"
  | "line-number"
  | "layer"
  | "layer-account"
  | "layer-consumed"
  | "restore-exceeds-original";

/** `DomainError("INVALID_INPUT")` that names the broken FIFO rule; callers keep catching DomainError. */
export class FifoInputError extends DomainError {
  readonly rule: FifoInvalidRule;
  constructor(rule: FifoInvalidRule) {
    super("INVALID_INPUT");
    this.rule = rule;
    this.name = "FifoInputError";
  }
}

/** One cost layer; `sequence` is the receipt movement that created it. */
export interface FifoLayer {
  readonly sequence: number;
  readonly inventoryAccount: string;
  readonly originalQuantityMicros: number;
  readonly originalCostMinor: number;
  readonly remainingQuantityMicros: number;
  readonly remainingCostMinor: number;
}

export interface FifoReceipt {
  readonly sequence: number;
  readonly inventoryAccount: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
}

/** What one issue took from one layer; the account is the one fixed on that layer (D655). */
export interface FifoConsumption {
  readonly layerSequence: number;
  readonly inventoryAccount: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
}

export interface FifoIssue {
  readonly consumptions: readonly FifoConsumption[];
  readonly costMinor: number;
}

export interface FifoIssueLine {
  readonly lineNumber: number;
  readonly quantityMicros: number;
}

export interface InsufficientStock {
  readonly ok: false;
  readonly code: typeof INSUFFICIENT_STOCK;
  readonly availableMicros: number;
  readonly requiredMicros: number;
}

export type FifoConsumeResult =
  | { readonly ok: true; readonly layers: FifoLayer[]; readonly issue: FifoIssue }
  | InsufficientStock;

export type FifoConsumeLinesResult =
  | {
      readonly ok: true;
      readonly layers: FifoLayer[];
      readonly issues: ReadonlyMap<number, FifoIssue>;
    }
  | InsufficientStock;

export interface FifoReceiptReversal {
  readonly layers: FifoLayer[];
  readonly quantityMicros: number;
  readonly costMinor: number;
}

function invalid(rule: FifoInvalidRule): never {
  throw new FifoInputError(rule);
}

function requireQuantity(value: number): void {
  if (!Number.isSafeInteger(value) || value <= 0) invalid("quantity");
}

function requireCost(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) invalid("cost");
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Adds in BigInt so a total past 2^53 cannot silently round; such a total is rejected with
 * `DomainError("OVERFLOW")`, the same contract as `checkedMinor`.
 */
function sum(values: readonly number[]): number {
  const total = values.reduce((exact, value) => exact + BigInt(value), 0n);
  if (total > MAX_SAFE || total < -MAX_SAFE) throw new DomainError("OVERFLOW");
  return Number(total);
}

/** Total remaining quantity across the layers. */
export function availableMicros(layers: readonly FifoLayer[]): number {
  return sum(layers.map((layer) => layer.remainingQuantityMicros));
}

/** D650: a partial take is rounded half-up; the take that empties a layer gets the rest. */
function takeCost(layer: FifoLayer, quantityMicros: number): number {
  if (quantityMicros === layer.remainingQuantityMicros) return layer.remainingCostMinor;
  const exact = BigInt(layer.remainingCostMinor) * BigInt(quantityMicros);
  return Number(halfUp(exact, BigInt(layer.remainingQuantityMicros)));
}

function byLayerSequence(left: FifoLayer, right: FifoLayer): number {
  return left.sequence - right.sequence;
}

/** Appends the layer created by a receipt; its sequence must come after every existing layer. */
export function receive(layers: readonly FifoLayer[], receipt: FifoReceipt): FifoLayer[] {
  requireQuantity(receipt.quantityMicros);
  requireCost(receipt.costMinor);
  if (!Number.isSafeInteger(receipt.sequence)) invalid("sequence");
  if (layers.some((layer) => layer.sequence >= receipt.sequence)) invalid("sequence-order");
  return [
    ...layers,
    {
      sequence: receipt.sequence,
      inventoryAccount: receipt.inventoryAccount,
      originalQuantityMicros: receipt.quantityMicros,
      originalCostMinor: receipt.costMinor,
      remainingQuantityMicros: receipt.quantityMicros,
      remainingCostMinor: receipt.costMinor,
    },
  ];
}

/**
 * Takes `quantityMicros` from the earliest remaining layers. When stock is short nothing is
 * taken and the result carries the available and required quantities.
 */
export function consume(layers: readonly FifoLayer[], quantityMicros: number): FifoConsumeResult {
  requireQuantity(quantityMicros);
  const available = availableMicros(layers);
  if (available < quantityMicros) return insufficient(available, quantityMicros);
  const next: FifoLayer[] = [];
  const consumptions: FifoConsumption[] = [];
  let outstanding = quantityMicros;
  for (const layer of [...layers].sort(byLayerSequence)) {
    const taken = Math.min(outstanding, layer.remainingQuantityMicros);
    if (taken === 0) {
      next.push(layer);
      continue;
    }
    outstanding -= taken;
    const consumption = consumptionFrom(layer, taken);
    consumptions.push(consumption);
    next.push(withRemaining(layer, -consumption.quantityMicros, -consumption.costMinor));
  }
  const issue = { consumptions, costMinor: sum(consumptions.map((item) => item.costMinor)) };
  return { ok: true, layers: next, issue };
}

/**
 * Consumes several lines of one invoice for the same product in line-number order. The group
 * is all or nothing: when the total is short, no line is consumed.
 */
export function consumeLines(
  layers: readonly FifoLayer[],
  lines: readonly FifoIssueLine[],
): FifoConsumeLinesResult {
  for (const line of lines) requireQuantity(line.quantityMicros);
  if (new Set(lines.map((line) => line.lineNumber)).size !== lines.length) invalid("line-number");
  const required = sum(lines.map((line) => line.quantityMicros));
  const available = availableMicros(layers);
  if (available < required) return insufficient(available, required);
  const issues = new Map<number, FifoIssue>();
  let current = [...layers];
  for (const line of [...lines].sort((left, right) => left.lineNumber - right.lineNumber)) {
    const result = consume(current, line.quantityMicros);
    // Cannot be short after the group total check; the branch only narrows the type.
    if (!result.ok) return result;
    current = result.layers;
    issues.set(line.lineNumber, result.issue);
  }
  return { ok: true, layers: current, issues };
}

/** Returns consumptions to their layers unchanged (cancelling a sales invoice, R8). */
export function restore(
  layers: readonly FifoLayer[],
  consumptions: readonly FifoConsumption[],
): FifoLayer[] {
  const bySequence = new Map(layers.map((layer) => [layer.sequence, layer]));
  requireRestorable(bySequence, consumptions);
  for (const consumption of consumptions) {
    const layer = bySequence.get(consumption.layerSequence) ?? invalid("layer");
    bySequence.set(layer.sequence, restoredLayer(layer, consumption));
  }
  return layers.map((layer) => bySequence.get(layer.sequence) ?? layer);
}

/**
 * Empties the layer of a cancelled purchase (R8). R6 guarantees the layer is untouched, so a
 * layer whose remaining differs from its original is rejected.
 */
export function reverseReceipt(
  layers: readonly FifoLayer[],
  layerSequence: number,
): FifoReceiptReversal {
  const layer = layers.find((candidate) => candidate.sequence === layerSequence);
  if (!layer) invalid("layer");
  if (
    layer.remainingQuantityMicros !== layer.originalQuantityMicros ||
    layer.remainingCostMinor !== layer.originalCostMinor
  )
    invalid("layer-consumed");
  const emptied = withRemaining(layer, -layer.remainingQuantityMicros, -layer.remainingCostMinor);
  return {
    layers: layers.map((candidate) => (candidate === layer ? emptied : candidate)),
    quantityMicros: layer.originalQuantityMicros,
    costMinor: layer.originalCostMinor,
  };
}

function insufficient(available: number, required: number): InsufficientStock {
  return {
    ok: false,
    code: INSUFFICIENT_STOCK,
    availableMicros: available,
    requiredMicros: required,
  };
}

function consumptionFrom(layer: FifoLayer, quantityMicros: number): FifoConsumption {
  return {
    layerSequence: layer.sequence,
    inventoryAccount: layer.inventoryAccount,
    quantityMicros,
    costMinor: takeCost(layer, quantityMicros),
  };
}

function withRemaining(layer: FifoLayer, quantityDelta: number, costDelta: number): FifoLayer {
  return {
    ...layer,
    remainingQuantityMicros: sum([layer.remainingQuantityMicros, quantityDelta]),
    remainingCostMinor: sum([layer.remainingCostMinor, costDelta]),
  };
}

function requireRestorable(
  bySequence: ReadonlyMap<number, FifoLayer>,
  consumptions: readonly FifoConsumption[],
): void {
  for (const consumption of consumptions) {
    requireQuantity(consumption.quantityMicros);
    requireCost(consumption.costMinor);
    const layer = bySequence.get(consumption.layerSequence);
    if (!layer) invalid("layer");
    if (layer.inventoryAccount !== consumption.inventoryAccount) invalid("layer-account");
  }
}

/** A restore that would lift a layer above its original quantity or cost is rejected. */
function restoredLayer(layer: FifoLayer, consumption: FifoConsumption): FifoLayer {
  const restored = withRemaining(layer, consumption.quantityMicros, consumption.costMinor);
  if (
    restored.remainingQuantityMicros > restored.originalQuantityMicros ||
    restored.remainingCostMinor > restored.originalCostMinor
  )
    invalid("restore-exceeds-original");
  return restored;
}

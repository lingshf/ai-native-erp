import { checkedCode, formatMicros, formatMinor } from "@erp/core/domain";
import {
  checkedInventoryDay,
  type InventoryBalance,
  type InventoryInterpretFacts,
  type InventoryMovementKind,
} from "../inventory.ts";
import type { MasterDataRepository } from "../master-data.ts";
import { inventoryMovementKinds } from "../trade-inventory-repository.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

export const INVENTORY_ITEM_MAX_LAYERS = 10;
/** The widest per-kind total the scope sends: one stored integer, 2^63 − 1 micros or minor units. */
export const INVENTORY_KIND_TOTAL_MAX = 2n ** 63n - 1n;

type Layer = {
  readonly sequence: number;
  readonly receivedOn: string;
  readonly originalQuantity: string;
  readonly originalCost: string;
  readonly remainingQuantity: string;
  readonly remainingCost: string;
};
/**
 * AI-15 `inventoryItem` (AI epic §2.1, D995): the only keys sent for this scope. One stock
 * product's balance, its movements summed per kind up to `asOf`, and its current FIFO layers.
 * Never the product code or name, a document, count or party, `side`, the inventory account, or a
 * single movement. Quantities and amounts are decimal strings, signed (in positive, out negative).
 */
export interface InventoryItemContext {
  readonly scope: "inventoryItem";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly method: "FIFO";
  readonly asOf: string | null;
  readonly balance: {
    readonly quantity: string;
    readonly value: string;
    /** value ÷ quantity, half away from zero to the company scale; null with no stock. */
    readonly averageCost: string | null;
  };
  /** Kinds that occur up to `asOf`, in `inventoryMovementKindSchema` order. */
  readonly movementsByKind: readonly {
    readonly kind: InventoryMovementKind;
    readonly count: number;
    readonly quantity: string;
    readonly value: string;
  }[];
  readonly movementCount: number;
  /** Current layers with quantity left, by sequence, at most 10; never rolled back to `asOf`. */
  readonly layers: readonly Layer[];
  readonly omittedLayers: number;
  readonly exhaustedLayers: number;
  readonly layersAreCurrent: true;
}

export function acceptsInventoryItem({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "inventoryItem") return false;
  try {
    checkedCode(scope.product);
    checkedInventoryDay(scope.asOf);
    return true;
  } catch {
    return false;
  }
}

const abs = (value: bigint) => (value < 0n ? -value : value);

/** Signed integer micros as a decimal quantity. */
function quantityText(micros: number | bigint): string {
  const value = BigInt(micros);
  return value < 0n ? `-${formatMicros(-value)}` : formatMicros(value);
}

/** Minor units `magnitude` as a decimal with `scale` places, exact past 2^53. */
function minorText(magnitude: bigint, scale: number, negative: boolean) {
  const text = magnitude.toString().padStart(scale + 1, "0");
  const decimal = scale ? `${text.slice(0, -scale)}.${text.slice(-scale)}` : text;
  return negative ? `-${decimal}` : decimal;
}

/** Exact in BigInt: a safe value over 1 micro can give an unsafe unit cost. */
function averageCostText(valueMinor: number, quantityMicros: number, scale: number) {
  if (quantityMicros === 0) return null;
  const numerator = BigInt(valueMinor) * 1_000_000n;
  const denominator = BigInt(quantityMicros);
  const [top, bottom] = [abs(numerator), abs(denominator)];
  const rounded = (top * 2n + bottom) / (bottom * 2n);
  return minorText(rounded, scale, numerator < 0n !== denominator < 0n);
}

function balanceSummary(balance: InventoryBalance, scale: number) {
  return {
    quantity: quantityText(balance.quantityMicros),
    value: formatMinor(balance.valueMinor, scale),
    averageCost: averageCostText(balance.valueMinor, balance.quantityMicros, scale),
  };
}

/** The kinds that occur, in the schema's order, with their signed totals, exact at any width. */
function kindSummary(kinds: InventoryInterpretFacts["kinds"], scale: number) {
  const byKind = new Map(kinds.map((total) => [total.kind, total]));
  return inventoryMovementKinds.flatMap((kind) => {
    const total = byKind.get(kind);
    if (!total) return [];
    const { count, quantityMicros, costMinor } = total;
    return [
      {
        kind,
        count,
        quantity: quantityText(quantityMicros),
        value: minorText(abs(costMinor), scale, costMinor < 0n),
      },
    ];
  });
}

/** The listed layers without their inventory account, and how many open layers are not listed. */
function layerSummary(facts: InventoryInterpretFacts, scale: number) {
  const layers = facts.layers.slice(0, INVENTORY_ITEM_MAX_LAYERS).map(
    (layer): Layer => ({
      sequence: layer.sequence,
      receivedOn: layer.receivedOn,
      originalQuantity: quantityText(layer.originalQuantityMicros),
      originalCost: formatMinor(layer.originalCostMinor, scale),
      remainingQuantity: quantityText(layer.remainingQuantityMicros),
      remainingCost: formatMinor(layer.remainingCostMinor, scale),
    }),
  );
  return {
    layers,
    omittedLayers: facts.openLayers - layers.length,
    exhaustedLayers: facts.exhaustedLayers,
  };
}

/**
 * An unknown product, a service product or one of another company is the balance endpoint's
 * NOT_FOUND. Reads the company, the balance and the facts' two statements; nothing per movement.
 */
export async function readInventoryItemContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<InventoryItemContext> {
  if (input.scope.kind !== "inventoryItem") throw new TypeError("inventoryItem scope expected");
  const { company, scope } = input;
  const { currency, scale } = required(await repo.company(company));
  const balance = required(await repo.inventoryBalance(company, scope.product, scope.asOf));
  const facts = await repo.inventoryInterpretFacts(
    company,
    scope.product,
    scope.asOf,
    INVENTORY_ITEM_MAX_LAYERS,
  );
  const movementsByKind = kindSummary(facts.kinds, scale);
  return {
    scope: "inventoryItem",
    teaching: input.teaching,
    language: input.language,
    currency,
    method: "FIFO",
    asOf: scope.asOf ?? null,
    balance: balanceSummary(balance, scale),
    movementsByKind,
    movementCount: movementsByKind.reduce((sum, kind) => sum + kind.count, 0),
    ...layerSummary(facts, scale),
    layersAreCurrent: true,
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const inventoryItemInstructions = [
  "Interpret one stock item of the inventory ledger for an accounting student, in plain text only.",
  "Quote `balance` (quantity, value and `averageCost`, which is value divided by quantity; null",
  "means no stock). Explain each entry of `movementsByKind` (count and signed quantity and value;",
  "a sales return re-enters stock at its original issue cost). The method is FIFO: the oldest",
  "remaining layer in `layers` is issued first. When `omittedLayers` is above 0 say that many open",
  "layers are not listed; `exhaustedLayers` are used up. The layers are the current state: when",
  "`asOf` is set, say the balance and movements are as of that day but the layers are not rolled",
  "back to it. Do not guess the product, documents or parties; they are not sent. Amounts are",
  "decimal strings in `currency`.",
].join(" ");

/** Digits of a decimal string as an integer at `places` (a total's fraction is never longer). */
const magnitude = (text: string, places = 0) => {
  const [whole = "", fraction = ""] = text.replace("-", "").split(".");
  return BigInt(whole + fraction.padEnd(places, "0"));
};

/**
 * A kind total wider than one stored integer (2^63 − 1 micros or minor units) is read exactly but
 * refused as `scope_too_large` at `movementsByKind`, the code the panel already words, so the
 * answer's widths stay bounded (D990, D999) and the model is never asked.
 */
export function inventoryItemRefusal(context: AiInterpretContext) {
  if (context.scope !== "inventoryItem") return undefined;
  const wide = context.movementsByKind.some(
    ({ quantity, value }) =>
      magnitude(quantity, 6) > INVENTORY_KIND_TOTAL_MAX ||
      magnitude(value) > INVENTORY_KIND_TOTAL_MAX,
  );
  return wide ? [{ path: ["movementsByKind"], code: "scope_too_large" }] : undefined;
}

/** AI-15 (D995): the registry entry; one item, cut internally to 10 layers. */
export const inventoryItemScope = {
  accepts: acceptsInventoryItem,
  read: readInventoryItemContext,
  rows: () => 1,
  maxRows: 1,
  refusal: inventoryItemRefusal,
};

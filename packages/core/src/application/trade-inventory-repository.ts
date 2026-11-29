// INV-03/INV-04: the inventory rows and the reads / writes trade posting needs, always inside the
// posting transaction. Infra storage maps these to `inventory_*` (migration 021).
import type { InventoryMovementKind } from "./inventory.ts";

export const inventoryMovementKinds = [
  "receipt",
  "issue",
  "receipt_reversal",
  "issue_reversal",
] as const satisfies readonly InventoryMovementKind[];

/** One row of `inventory_movements`; `sequence` is assigned on insert. */
export interface InventoryMovement {
  readonly sequence: number;
  readonly company: string;
  readonly kind: InventoryMovementKind;
  readonly product: string;
  readonly accountingDate: string;
  readonly documentId: string;
  readonly lineId: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
  readonly journalId: string;
  readonly reversesSequence: number | null;
}
export type NewInventoryMovement = Omit<InventoryMovement, "sequence">;

/** One row of `inventory_layers`; `sequence` is the receipt movement that created it. */
export interface InventoryLayer {
  readonly company: string;
  readonly sequence: number;
  readonly product: string;
  readonly inventoryAccount: string;
  readonly originalQuantityMicros: number;
  readonly originalCostMinor: number;
  readonly remainingQuantityMicros: number;
  readonly remainingCostMinor: number;
}
export type NewInventoryLayer = Omit<
  InventoryLayer,
  "remainingQuantityMicros" | "remainingCostMinor"
>;
export type InventoryLayerRemaining = Pick<
  InventoryLayer,
  "company" | "sequence" | "remainingQuantityMicros" | "remainingCostMinor"
>;

/** One row of `inventory_consumptions`: what an issue movement took from one layer. */
export interface InventoryConsumption {
  readonly company: string;
  readonly movementSequence: number;
  readonly layerSequence: number;
  readonly inventoryAccount: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
}

export interface TradeInventoryRepository {
  /** Every movement written for one invoice, in posting order. */
  inventoryMovementsOfDocument(company: string, documentId: string): Promise<InventoryMovement[]>;
  /** R1: the latest accounting date of any movement, per product; unmoved products are absent. */
  inventoryHighWater(
    company: string,
    products: readonly string[],
  ): Promise<ReadonlyMap<string, string>>;
  /**
   * R5/R6: other documents with a valid (not reversed) receipt or issue of the products after
   * `afterSequence`, first movement first, at most `limit`.
   */
  inventoryLaterDocuments(query: {
    readonly company: string;
    readonly products: readonly string[];
    readonly afterSequence: number;
    readonly fromDate: string;
    readonly documentId: string;
    readonly limit: number;
  }): Promise<string[]>;
  /** The layers with these sequences, in sequence order; unknown sequences are absent. */
  inventoryLayers(company: string, sequences: readonly number[]): Promise<InventoryLayer[]>;
  /** INV-04: the products' layers with quantity left, per product oldest first (FIFO order). */
  inventoryOpenLayers(company: string, products: readonly string[]): Promise<InventoryLayer[]>;
  /** INV-04: what these issue movements took from each layer, by movement then layer. */
  inventoryConsumptions(
    company: string,
    movementSequences: readonly number[],
  ): Promise<InventoryConsumption[]>;
  /** Inserts one movement and returns its global sequence. */
  insertInventoryMovement(movement: NewInventoryMovement): Promise<number>;
  /** Opens the layer of a receipt movement with its whole quantity and cost remaining. */
  insertInventoryLayer(layer: NewInventoryLayer): Promise<void>;
  insertInventoryConsumption(consumption: InventoryConsumption): Promise<void>;
  updateInventoryLayerRemaining(layer: InventoryLayerRemaining): Promise<void>;
}

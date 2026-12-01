// INV-03/INV-04: the inventory rows and the reads / writes trade posting needs, always inside the
// posting transaction. Infra storage maps these to `inventory_*` (migrations 021, 023).
import type { InventoryMovementKind } from "./inventory.ts";

export const inventoryMovementKinds = [
  "receipt",
  "issue",
  "receipt_reversal",
  "issue_reversal",
  "purchase_return",
  "sales_return",
  "purchase_return_reversal",
  "sales_return_reversal",
  "count_surplus",
  "count_shortage",
  "count_surplus_reversal",
  "count_shortage_reversal",
] as const satisfies readonly InventoryMovementKind[];

/** One row of `inventory_movements`; `sequence` is assigned on insert. */
export interface InventoryMovement {
  readonly sequence: number;
  readonly company: string;
  readonly kind: InventoryMovementKind;
  readonly product: string;
  readonly accountingDate: string;
  /** INV-14 (§16.7): the invoice line; null on count movements. */
  readonly documentId: string | null;
  readonly lineId: string | null;
  readonly quantityMicros: number;
  readonly costMinor: number;
  /** D809: null only on a zero-cost count movement whose count posted no journal. */
  readonly journalId: string | null;
  readonly reversesSequence: number | null;
  /** INV-09: the credit note of a return or return reversal; null otherwise. */
  readonly creditId: string | null;
  /** INV-09: the receipt (purchase return) or issue (sales return) a return comes from. */
  readonly sourceSequence: number | null;
  /** INV-14 (§16.7): the count line of a count movement; null otherwise. */
  readonly countId: string | null;
  readonly countLineNo: number | null;
}
export type NewInventoryMovement = Omit<InventoryMovement, "sequence">;

/** INV-09 (§15.7): the group a cancellation starts from, excluded from its later groups. */
export interface InventoryGroupRef {
  readonly kind: "document" | "credit" | "count";
  readonly id: string;
}
/** Later invoices (receipts / issues), credits (returns) and counts, first movement first. */
export interface InventoryLaterGroups {
  readonly documents: string[];
  readonly credits: string[];
  readonly counts: string[];
}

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
   * R5/R6 (§15.7): other groups with a valid (not reversed) receipt, issue or return of the
   * products after `afterSequence`, first movement first, at most `limit` groups. An invoice
   * group holds its original movements, a credit group its returns; `self` is never returned.
   */
  inventoryLaterDocuments(query: {
    readonly company: string;
    readonly products: readonly string[];
    readonly afterSequence: number;
    readonly fromDate: string;
    readonly self: InventoryGroupRef;
    readonly limit: number;
  }): Promise<InventoryLaterGroups>;
  /** INV-09: every return and return reversal of one credit note, in posting order. */
  inventoryMovementsOfCredit(company: string, creditId: string): Promise<InventoryMovement[]>;
  /**
   * INV-09 (§15.3): the quantity already returned from each source movement by returns that
   * are not reversed; sources without such returns are absent.
   */
  inventoryReturnedQuantities(
    company: string,
    sourceSequences: readonly number[],
  ): Promise<ReadonlyMap<number, number>>;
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
  /** INV-09 (§15.3): a sales return movement and its new layer with everything remaining. */
  insertSalesReturn(movement: NewInventoryMovement, inventoryAccount: string): Promise<number>;
  /** INV-09 (§15.2): a purchase return movement, consuming from its source receipt's layer. */
  insertPurchaseReturn(movement: NewInventoryMovement): Promise<number>;
  /** INV-09 (§15.7): reverses a purchase return, giving its consumption back to the layer. */
  insertPurchaseReturnReversal(reversal: NewInventoryMovement): Promise<number>;
  /** INV-09 (§15.7): reverses a sales return and empties its untouched layer. */
  insertSalesReturnReversal(reversal: NewInventoryMovement): Promise<number>;
}

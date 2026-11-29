import { StorageError } from "@erp/core/application";
import { int, str } from "./trade-document-rows.ts";
import type { Row } from "./types.ts";

export const inventoryMovementKinds = [
  "receipt",
  "issue",
  "receipt_reversal",
  "issue_reversal",
] as const;
export type InventoryMovementKind = (typeof inventoryMovementKinds)[number];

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

/** One row of `inventory_consumptions`: what an issue movement took from one layer. */
export interface InventoryConsumption {
  readonly company: string;
  readonly movementSequence: number;
  readonly layerSequence: number;
  readonly inventoryAccount: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
}

function movementKind(value: unknown): InventoryMovementKind {
  const kind = inventoryMovementKinds.find((candidate) => candidate === value);
  if (!kind) throw new StorageError("STORAGE_FAILURE");
  return kind;
}

export function inventoryMovementRow(row: Row): InventoryMovement {
  return {
    sequence: int(row.sequence),
    company: str(row.company_id),
    kind: movementKind(row.kind),
    product: str(row.product_id),
    accountingDate: str(row.accounting_date),
    documentId: str(row.document_id),
    lineId: str(row.line_id),
    quantityMicros: int(row.quantity_micros),
    costMinor: int(row.cost_minor),
    journalId: str(row.journal_id),
    reversesSequence: row.reverses_sequence === null ? null : int(row.reverses_sequence),
  };
}

export function inventoryLayerRow(row: Row): InventoryLayer {
  return {
    company: str(row.company_id),
    sequence: int(row.sequence),
    product: str(row.product_id),
    inventoryAccount: str(row.inventory_account),
    originalQuantityMicros: int(row.original_quantity_micros),
    originalCostMinor: int(row.original_cost_minor),
    remainingQuantityMicros: int(row.remaining_quantity_micros),
    remainingCostMinor: int(row.remaining_cost_minor),
  };
}

export function inventoryConsumptionRow(row: Row): InventoryConsumption {
  return {
    company: str(row.company_id),
    movementSequence: int(row.movement_sequence),
    layerSequence: int(row.layer_sequence),
    inventoryAccount: str(row.inventory_account),
    quantityMicros: int(row.quantity_micros),
    costMinor: int(row.cost_minor),
  };
}

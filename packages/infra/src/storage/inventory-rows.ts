import type {
  InventoryConsumption,
  InventoryLayer,
  InventoryMovement,
  InventoryMovementKind,
} from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import { inventoryMovementKinds } from "@erp/core/application/trade-inventory-repository";
import { int, str } from "./trade-document-rows.ts";
import type { Row } from "./types.ts";

export {
  inventoryMovementKinds,
  type InventoryConsumption,
  type InventoryLayer,
  type InventoryMovement,
  type InventoryMovementKind,
  type NewInventoryMovement,
} from "@erp/core/application";
function movementKind(value: unknown): InventoryMovementKind {
  const kind = inventoryMovementKinds.find((candidate) => candidate === value);
  if (!kind) throw new StorageError("STORAGE_FAILURE");
  return kind;
}

const nullableInt = (value: unknown) => (value === null ? null : int(value));
const nullableStr = (value: unknown) => (value === null ? null : str(value));

export function inventoryMovementRow(row: Row): InventoryMovement {
  return {
    sequence: int(row.sequence),
    company: str(row.company_id),
    kind: movementKind(row.kind),
    product: str(row.product_id),
    accountingDate: str(row.accounting_date),
    documentId: nullableStr(row.document_id),
    lineId: nullableStr(row.line_id),
    quantityMicros: int(row.quantity_micros),
    costMinor: int(row.cost_minor),
    journalId: nullableStr(row.journal_id),
    reversesSequence: nullableInt(row.reverses_sequence),
    creditId: nullableStr(row.credit_id),
    sourceSequence: nullableInt(row.source_sequence),
    countId: nullableStr(row.count_id),
    countLineNo: nullableInt(row.count_line_no),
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

import { StorageError } from "@erp/core/application/storage";
import type {
  InventoryConsumption,
  InventoryLayer,
  NewInventoryMovement,
} from "./inventory-rows.ts";
import { int } from "./trade-document-rows.ts";
import type { Connection } from "./types.ts";

/** Inserts one movement and returns its global sequence. */
export async function insertInventoryMovement(
  connection: Pick<Connection, "query">,
  movement: NewInventoryMovement,
): Promise<number> {
  const [row] = await connection.query(
    "INSERT INTO inventory_movements(company_id,kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,journal_id,reverses_sequence,credit_id,source_sequence,count_id,count_line_no) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING sequence",
    [
      movement.company,
      movement.kind,
      movement.product,
      movement.accountingDate,
      movement.documentId,
      movement.lineId,
      movement.quantityMicros,
      movement.costMinor,
      movement.journalId,
      movement.reversesSequence,
      movement.creditId,
      movement.sourceSequence,
      movement.countId,
      movement.countLineNo,
    ],
  );
  if (!row) throw new StorageError("STORAGE_FAILURE");
  return int(row.sequence);
}

/** Opens the layer of a receipt movement with its whole quantity and cost remaining. */
export async function insertInventoryLayer(
  connection: Pick<Connection, "query">,
  layer: Omit<InventoryLayer, "remainingQuantityMicros" | "remainingCostMinor">,
): Promise<void> {
  await connection.query(
    "INSERT INTO inventory_layers(company_id,sequence,product_id,inventory_account,original_quantity_micros,original_cost_minor,remaining_quantity_micros,remaining_cost_minor) VALUES(?,?,?,?,?,?,?,?)",
    [
      layer.company,
      layer.sequence,
      layer.product,
      layer.inventoryAccount,
      layer.originalQuantityMicros,
      layer.originalCostMinor,
      layer.originalQuantityMicros,
      layer.originalCostMinor,
    ],
  );
}

export async function insertInventoryConsumption(
  connection: Pick<Connection, "query">,
  consumption: InventoryConsumption,
): Promise<void> {
  await connection.query(
    "INSERT INTO inventory_consumptions(company_id,movement_sequence,layer_sequence,inventory_account,quantity_micros,cost_minor) VALUES(?,?,?,?,?,?)",
    [
      consumption.company,
      consumption.movementSequence,
      consumption.layerSequence,
      consumption.inventoryAccount,
      consumption.quantityMicros,
      consumption.costMinor,
    ],
  );
}

/** Sets what remains of a layer; the only update the layer triggers allow. */
export async function updateInventoryLayerRemaining(
  connection: Pick<Connection, "query">,
  layer: Pick<
    InventoryLayer,
    "company" | "sequence" | "remainingQuantityMicros" | "remainingCostMinor"
  >,
): Promise<void> {
  const rows = await connection.query(
    "UPDATE inventory_layers SET remaining_quantity_micros=?,remaining_cost_minor=? WHERE company_id=? AND sequence=? RETURNING sequence",
    [layer.remainingQuantityMicros, layer.remainingCostMinor, layer.company, layer.sequence],
  );
  if (rows.length !== 1) throw new StorageError("NOT_FOUND");
}

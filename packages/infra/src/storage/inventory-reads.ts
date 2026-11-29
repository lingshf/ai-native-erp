import {
  type InventoryConsumption,
  type InventoryLayer,
  type InventoryMovement,
  inventoryConsumptionRow,
  inventoryLayerRow,
  inventoryMovementRow,
} from "./inventory-rows.ts";
import type { Connection } from "./types.ts";

/** Every movement written for one invoice, in posting order. */
export async function inventoryMovementsOfDocument(
  connection: Pick<Connection, "query">,
  company: string,
  documentId: string,
): Promise<InventoryMovement[]> {
  const rows = await connection.query(
    "SELECT * FROM inventory_movements WHERE company_id=? AND document_id=? ORDER BY sequence",
    [company, documentId],
  );
  return rows.map(inventoryMovementRow);
}

/**
 * Layers of a product with quantity left, oldest receipt first (FIFO order). INDEXED BY as in
 * TORD-05: without ANALYZE statistics SQLite prefers the primary key, which would walk every layer
 * of the company; the partial index holds only open layers of the product, already in order.
 */
export async function openInventoryLayers(
  connection: Pick<Connection, "query">,
  company: string,
  product: string,
): Promise<InventoryLayer[]> {
  const rows = await connection.query(
    "SELECT * FROM inventory_layers INDEXED BY inventory_layers_open WHERE company_id=? AND product_id=? AND remaining_quantity_micros>0 ORDER BY sequence",
    [company, product],
  );
  return rows.map(inventoryLayerRow);
}

/** What one issue movement took from each layer, oldest layer first. */
export async function inventoryConsumptionsOfMovement(
  connection: Pick<Connection, "query">,
  company: string,
  movementSequence: number,
): Promise<InventoryConsumption[]> {
  const rows = await connection.query(
    "SELECT * FROM inventory_consumptions WHERE company_id=? AND movement_sequence=? ORDER BY layer_sequence",
    [company, movementSequence],
  );
  return rows.map(inventoryConsumptionRow);
}

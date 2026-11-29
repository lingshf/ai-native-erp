import {
  type InventoryConsumption,
  type InventoryLayer,
  inventoryConsumptionRow,
  inventoryLayerRow,
} from "./inventory-rows.ts";
import type { Connection } from "./types.ts";

type Query = Pick<Connection, "query">;

/** Sequence lists can be long, so they travel as one JSON parameter rather than one per value. */
const sequenceList = "SELECT value FROM json_each(?)";

/**
 * INV-04: open layers of several products in one read, per product oldest first. INDEXED BY as in
 * `openInventoryLayers`; products per invoice are bounded by the line limit, so one placeholder
 * each is safe.
 */
export async function openInventoryLayersOf(
  connection: Query,
  company: string,
  products: readonly string[],
): Promise<InventoryLayer[]> {
  if (!products.length) return [];
  const rows = await connection.query(
    `SELECT * FROM inventory_layers INDEXED BY inventory_layers_open WHERE company_id=? AND product_id IN (${products.map(() => "?").join(",")}) AND remaining_quantity_micros>0 ORDER BY product_id, sequence`,
    [company, ...products],
  );
  return rows.map(inventoryLayerRow);
}

/** The layers with these sequences, in sequence order, by primary key. */
export async function inventoryLayersOf(
  connection: Query,
  company: string,
  sequences: readonly number[],
): Promise<InventoryLayer[]> {
  if (!sequences.length) return [];
  const rows = await connection.query(
    `SELECT * FROM inventory_layers WHERE company_id=? AND sequence IN (${sequenceList}) ORDER BY sequence`,
    [company, JSON.stringify(sequences)],
  );
  return rows.map(inventoryLayerRow);
}

/** What these issue movements took from each layer, by movement then layer, by primary key. */
export async function inventoryConsumptionsOf(
  connection: Query,
  company: string,
  movementSequences: readonly number[],
): Promise<InventoryConsumption[]> {
  if (!movementSequences.length) return [];
  const rows = await connection.query(
    `SELECT * FROM inventory_consumptions WHERE company_id=? AND movement_sequence IN (${sequenceList}) ORDER BY movement_sequence, layer_sequence`,
    [company, JSON.stringify(movementSequences)],
  );
  return rows.map(inventoryConsumptionRow);
}

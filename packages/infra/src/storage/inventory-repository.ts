import type { TradeInventoryRepository } from "@erp/core/application";
import { inventoryLayerRow } from "./inventory-rows.ts";
import {
  inventoryConsumptionsOfMovement,
  inventoryMovementsOfDocument,
  openInventoryLayers,
} from "./inventory-reads.ts";
import {
  insertInventoryConsumption,
  insertInventoryLayer,
  insertInventoryMovement,
  updateInventoryLayerRemaining,
} from "./inventory-writes.ts";
import { str } from "./trade-document-rows.ts";
import type { Connection } from "./types.ts";

const placeholders = (values: readonly unknown[]) => values.map(() => "?").join(",");

export function inventoryRepository(db: Connection): TradeInventoryRepository {
  return {
    inventoryMovementsOfDocument: (company, documentId) =>
      inventoryMovementsOfDocument(db, company, documentId),
    async inventoryHighWater(company, products) {
      const rows = await db.query(
        `SELECT product_id, MAX(accounting_date) AS high_water FROM inventory_movements WHERE company_id=? AND product_id IN (${placeholders(products)}) GROUP BY product_id`,
        [company, ...products],
      );
      return new Map(rows.map((row) => [str(row.product_id), str(row.high_water)]));
    },
    async inventoryLaterDocuments({
      company,
      products,
      afterSequence,
      fromDate,
      documentId,
      limit,
    }) {
      // R5: a reversed receipt or issue no longer counts; the reversals themselves never do.
      const rows = await db.query(
        `SELECT m.document_id FROM inventory_movements m WHERE m.company_id=? AND m.product_id IN (${placeholders(products)}) AND m.accounting_date>=? AND m.sequence>? AND m.document_id<>? AND m.kind IN ('receipt','issue') AND NOT EXISTS (SELECT 1 FROM inventory_movements r WHERE r.reverses_sequence=m.sequence) GROUP BY m.document_id ORDER BY MIN(m.sequence) LIMIT ?`,
        [company, ...products, fromDate, afterSequence, documentId, limit],
      );
      return rows.map((row) => str(row.document_id));
    },
    async inventoryLayer(company, sequence) {
      const [row] = await db.query(
        "SELECT * FROM inventory_layers WHERE company_id=? AND sequence=?",
        [company, sequence],
      );
      return row ? inventoryLayerRow(row) : null;
    },
    inventoryOpenLayers: (company, product) => openInventoryLayers(db, company, product),
    inventoryConsumptions: (company, movementSequence) =>
      inventoryConsumptionsOfMovement(db, company, movementSequence),
    insertInventoryMovement: (movement) => insertInventoryMovement(db, movement),
    insertInventoryLayer: (layer) => insertInventoryLayer(db, layer),
    insertInventoryConsumption: (consumption) => insertInventoryConsumption(db, consumption),
    updateInventoryLayerRemaining: (layer) => updateInventoryLayerRemaining(db, layer),
  };
}

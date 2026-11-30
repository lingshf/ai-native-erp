import type { TradeInventoryRepository } from "@erp/core/application";
import {
  inventoryConsumptionsOf,
  inventoryLayersOf,
  openInventoryLayersOf,
} from "./inventory-batch-reads.ts";
import { inventoryMovementsOfDocument } from "./inventory-reads.ts";
import {
  inventoryLaterGroups,
  inventoryMovementsOfCredit,
  inventoryReturnedQuantities,
} from "./inventory-return-reads.ts";
import {
  insertPurchaseReturn,
  insertPurchaseReturnReversal,
  insertSalesReturn,
  insertSalesReturnReversal,
} from "./inventory-return-writes.ts";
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
    inventoryLaterDocuments: (query) => inventoryLaterGroups(db, query),
    inventoryMovementsOfCredit: (company, creditId) =>
      inventoryMovementsOfCredit(db, company, creditId),
    inventoryReturnedQuantities: (company, sources) =>
      inventoryReturnedQuantities(db, company, sources),
    inventoryLayers: (company, sequences) => inventoryLayersOf(db, company, sequences),
    inventoryOpenLayers: (company, products) => openInventoryLayersOf(db, company, products),
    inventoryConsumptions: (company, movements) => inventoryConsumptionsOf(db, company, movements),
    insertInventoryMovement: (movement) => insertInventoryMovement(db, movement),
    insertInventoryLayer: (layer) => insertInventoryLayer(db, layer),
    insertInventoryConsumption: (consumption) => insertInventoryConsumption(db, consumption),
    updateInventoryLayerRemaining: (layer) => updateInventoryLayerRemaining(db, layer),
    insertSalesReturn: (movement, account) => insertSalesReturn(db, movement, account),
    insertPurchaseReturn: (movement) => insertPurchaseReturn(db, movement),
    insertPurchaseReturnReversal: (reversal) => insertPurchaseReturnReversal(db, reversal),
    insertSalesReturnReversal: (reversal) => insertSalesReturnReversal(db, reversal),
  };
}

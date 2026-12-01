// INV-09: the posted stock ledger the return tests start from, and the returns they write through
// the storage functions (INV-11 adds the credit note command). Dates and ids are parameters, so the
// same arguments always give the same inventory rows (task "夹具时间与 ID").
import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { inventoryConsumptionsOfMovement } from "../../src/storage/inventory-reads.ts";
import {
  insertPurchaseReturn,
  insertPurchaseReturnReversal,
  insertSalesReturn,
  insertSalesReturnReversal,
} from "../../src/storage/inventory-return-writes.ts";
import {
  type InventoryMovement,
  type InventoryMovementKind,
  inventoryMovementRow,
  type NewInventoryMovement,
} from "../../src/storage/inventory-rows.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { sqliteBackend } from "../../src/storage/sqlite.ts";
import type { Connection } from "../../src/storage/types.ts";
import {
  fixedId,
  invoiceOnDay,
  keyOf,
  seedInventoryTemplate,
  stockLine,
} from "./inventory-ledger.ts";
import { tradeSteps } from "./trade-ledger.ts";

export const company = "DEFAULT";
/** The invoices of postedStockLedger. */
export const stockInvoices = { purchase: fixedId(1), sale: fixedId(2), cancelledSale: fixedId(3) };

/**
 * The inventory template with BOLT received (10), issued (4) and issued again (1) by an invoice
 * cancelled afterwards: a receipt and its layer, two issues with consumptions, an issue reversal.
 */
export async function postedStockLedger(filename: string): Promise<void> {
  await seedInventoryTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const { post, cancel } = tradeSteps({ filename, journals, service });
    const sale = { side: "AR", party: "C1" } as const;
    const invoices = [
      invoiceOnDay(1, "2026-01-05", [stockLine("L1", "BOLT", "10", "2.00")]),
      invoiceOnDay(2, "2026-01-10", [stockLine("L1", "BOLT", "4", "5.00")], sale),
      invoiceOnDay(3, "2026-01-15", [stockLine("L1", "BOLT", "1", "5.00")], sale),
    ];
    for (const command of invoices) await post(command, keyOf(command));
    await cancel(stockInvoices.cancelledSale);
  } finally {
    await store.close();
  }
  // Callers copy the file as a template, so nothing may be left in the write-ahead log.
  const db = new Database(filename);
  try {
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

/** Runs `work` on a storage connection to `filename`, then releases and closes it. */
export async function withConnection<T>(
  filename: string,
  work: (db: Connection) => Promise<T>,
): Promise<T> {
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, false);
  try {
    return await work(db);
  } finally {
    await db.release();
    await backend.close();
  }
}

/** Fixed ids from `start` on, one per call. */
export function counter(start: number): () => string {
  let next = start;
  return () => fixedId(next++);
}

export async function movementAt(db: Connection, sequence: number): Promise<InventoryMovement> {
  const [row] = await db.query(
    "SELECT * FROM inventory_movements WHERE company_id=? AND sequence=?",
    [company, sequence],
  );
  return inventoryMovementRow(row);
}
/** The first movement of `kind` on invoice `documentId`. */
export async function firstMovement(
  db: Connection,
  kind: InventoryMovementKind,
  documentId: string,
): Promise<InventoryMovement> {
  const [row] = await db.query(
    "SELECT * FROM inventory_movements WHERE company_id=? AND kind=? AND document_id=? ORDER BY sequence LIMIT 1",
    [company, kind, documentId],
  );
  return inventoryMovementRow(row);
}

/** Registers credit note `creditId` on the source's invoice; only its trade_item_sources row. */
export async function addCredit(db: Connection, source: InventoryMovement, creditId: string) {
  await db.query(
    "INSERT INTO trade_item_sources(company_id,item_id,kind,external_no,journal_id,original_id) VALUES(?,?,'credit',?,?,?)",
    [company, creditId, `CN-${creditId.slice(-4)}`, source.journalId, source.documentId],
  );
}

/** A return of `quantityMicros` of `source` under `creditId`, at the source's unit cost (floor). */
export function returnOf(
  source: InventoryMovement,
  creditId: string,
  quantityMicros: number,
  date: string,
): NewInventoryMovement {
  return {
    company,
    kind: source.kind === "receipt" ? "purchase_return" : "sales_return",
    product: source.product,
    accountingDate: date,
    documentId: source.documentId,
    lineId: source.lineId,
    quantityMicros,
    costMinor: Math.floor((source.costMinor * quantityMicros) / source.quantityMicros),
    journalId: source.journalId,
    reversesSequence: null,
    creditId,
    sourceSequence: source.sequence,
    countId: null,
    countLineNo: null,
  };
}

const reversalKinds: Partial<Record<InventoryMovementKind, InventoryMovementKind>> = {
  purchase_return: "purchase_return_reversal",
  sales_return: "sales_return_reversal",
};
/** The reversal of return `movement` on `date`. */
export function reversalOf(movement: InventoryMovement, date: string): NewInventoryMovement {
  const kind = reversalKinds[movement.kind];
  if (!kind) throw new Error(`${movement.kind} is not a return`);
  return {
    company,
    kind,
    product: movement.product,
    accountingDate: date,
    documentId: movement.documentId,
    lineId: movement.lineId,
    quantityMicros: movement.quantityMicros,
    costMinor: movement.costMinor,
    journalId: movement.journalId,
    reversesSequence: movement.sequence,
    creditId: movement.creditId,
    sourceSequence: null,
    countId: movement.countId,
    countLineNo: movement.countLineNo,
  };
}

/** Writes a return and reads it back; a sales return goes into the account its issue took from. */
export async function writeReturn(
  db: Connection,
  movement: NewInventoryMovement,
): Promise<InventoryMovement> {
  if (movement.kind === "purchase_return")
    return movementAt(db, await insertPurchaseReturn(db, movement));
  if (movement.sourceSequence === null) throw new Error("a return needs its source movement");
  const [taken] = await inventoryConsumptionsOfMovement(db, company, movement.sourceSequence);
  return movementAt(db, await insertSalesReturn(db, movement, taken.inventoryAccount));
}
export async function writeReversal(db: Connection, reversal: NewInventoryMovement) {
  if (reversal.kind === "purchase_return_reversal")
    return insertPurchaseReturnReversal(db, reversal);
  return insertSalesReturnReversal(db, reversal);
}

/**
 * On a postedStockLedger: a purchase return of 2 BOLT from the receipt and a sales return of 1
 * BOLT from the first issue, each under its own credit note from `nextId`, both on `date`.
 */
export async function seedInventoryReturn(
  db: Connection,
  { date, nextId }: { readonly date: string; readonly nextId: () => string },
) {
  const receipt = await firstMovement(db, "receipt", stockInvoices.purchase);
  const issue = await firstMovement(db, "issue", stockInvoices.sale);
  const returns: InventoryMovement[] = [];
  for (const [source, quantityMicros] of [
    [receipt, 2_000_000],
    [issue, 1_000_000],
  ] as const) {
    const creditId = nextId();
    await addCredit(db, source, creditId);
    returns.push(await writeReturn(db, returnOf(source, creditId, quantityMicros, date)));
  }
  const [purchaseReturn, salesReturn] = returns;
  return { receipt, issue, purchaseReturn, salesReturn };
}

/** The three inventory tables in primary key order, movements limited to `movementColumns`. */
export function inventoryTables(filename: string, movementColumns = "*") {
  const db = new Database(filename, { readonly: true });
  try {
    const all = (sql: string) => db.prepare(sql).all();
    return {
      inventory_movements: all(
        `SELECT ${movementColumns} FROM inventory_movements ORDER BY sequence`,
      ),
      inventory_layers: all("SELECT * FROM inventory_layers ORDER BY company_id,sequence"),
      inventory_consumptions: all(
        "SELECT * FROM inventory_consumptions ORDER BY company_id,movement_sequence,layer_sequence",
      ),
    };
  } finally {
    db.close();
  }
}
/** SHA-256 of inventoryTables: the determinism evidence of seedInventoryReturn. */
export const inventoryDigest = (filename: string) =>
  createHash("sha256")
    .update(JSON.stringify(inventoryTables(filename)))
    .digest("hex");

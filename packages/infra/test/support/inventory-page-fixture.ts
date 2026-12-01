// INV-06: the §5 example of design/inventory-design.md written straight into a posted ledger.
// WIDGET receives 10 for 1000 on 6/1, issues 4 (cost 400) on 6/3 and reverses the issue on 6/5;
// GADGET is a stock product that never moved.
import Database from "better-sqlite3";
import type { NewInventoryMovement } from "../../src/storage/inventory-rows.ts";
import {
  insertInventoryLayer,
  insertInventoryMovement,
  updateInventoryLayerRemaining,
} from "../../src/storage/inventory-writes.ts";
import { sqliteBackend } from "../../src/storage/sqlite.ts";
import type { Connection } from "../../src/storage/types.ts";

const company = "DEFAULT",
  inventoryAccount = "1000";
const units = (count: number) => count * 1_000_000;

async function addStockProduct(db: Connection, code: string, name: string): Promise<void> {
  await db.query(
    "INSERT INTO trade_products SELECT company_id,?,?,1,1,valid_from,valid_to,'stock',NULL,revenue_account,allowed_tax_codes,default_dimensions,?,(SELECT expense_account FROM trade_products WHERE company_id=? AND code='RENT'),NULL,NULL FROM trade_products WHERE company_id=? AND code='CONSULT'",
    [code, name, inventoryAccount, company, company],
  );
}

/** WIDGET movements on the first posted invoice line, under the first journal. */
async function movementOf(db: Connection) {
  const [line] = await db.query(
    "SELECT document_id,line_id FROM trade_document_lines WHERE company_id=? ORDER BY document_id,line_id LIMIT 1",
    [company],
  );
  const [journal] = await db.query(
    "SELECT id FROM journal_entries WHERE company_id=? ORDER BY id LIMIT 1",
    [company],
  );
  return (changes: Partial<NewInventoryMovement>): NewInventoryMovement => ({
    company,
    kind: "receipt",
    product: "WIDGET",
    accountingDate: "2026-06-01",
    documentId: String(line.document_id),
    lineId: String(line.line_id),
    quantityMicros: units(10),
    costMinor: 1000,
    journalId: String(journal.id),
    reversesSequence: null,
    creditId: null,
    sourceSequence: null,
    countId: null,
    countLineNo: null,
    ...changes,
  });
}

async function writeExample(db: Connection): Promise<void> {
  await addStockProduct(db, "GADGET", "Fictional gadget");
  await addStockProduct(db, "WIDGET", "Fictional widget");
  const movement = await movementOf(db);
  const receipt = await insertInventoryMovement(db, movement({}));
  await insertInventoryLayer(db, {
    company,
    sequence: receipt,
    product: "WIDGET",
    inventoryAccount,
    originalQuantityMicros: units(10),
    originalCostMinor: 1000,
  });
  const remaining = (quantity: number, cost: number) =>
    updateInventoryLayerRemaining(db, {
      company,
      sequence: receipt,
      remainingQuantityMicros: units(quantity),
      remainingCostMinor: cost,
    });
  const issued = { quantityMicros: units(4), costMinor: 400 };
  const issue = await insertInventoryMovement(
    db,
    movement({ kind: "issue", accountingDate: "2026-06-03", ...issued }),
  );
  await remaining(6, 600);
  await insertInventoryMovement(
    db,
    movement({
      kind: "issue_reversal",
      accountingDate: "2026-06-05",
      reversesSequence: issue,
      ...issued,
    }),
  );
  await remaining(10, 1000);
}

export async function seedInventoryExample(filename: string): Promise<void> {
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, false);
  try {
    await writeExample(db);
  } finally {
    await db.release();
    await backend.close();
  }
  // Callers copy the file as a template, so nothing may be left in the write-ahead log.
  const raw = new Database(filename);
  try {
    raw.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    raw.close();
  }
}

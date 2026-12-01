// INV-17a AC18 (D809, D657): 029 lets only zero-cost count movements lack a journal. Both upgrade
// paths (the adjacent one from fixed 028) keep inventory rows, schema objects and triggers.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  fxRevaluationMigrationVersion,
  latestMigrationVersion,
} from "../../src/storage/migrations.ts";
import {
  insertCountEventRow,
  insertCountLineRow,
  insertCountMovementRow,
  insertCountRow,
  undone,
} from "../support/inventory-count-fixture.ts";
import {
  columnsOf,
  postedTradeLedger,
  pragmaChecks,
  productTableRows,
  schemaObjects,
  schemaVersion,
  withFxUnrealizedStorage,
} from "../support/inventory-fixture.ts";
import { INVENTORY_ACCOUNT } from "../support/inventory-ledger.ts";
import { migrated, readOnly } from "../support/migration-rows.ts";
import {
  counter,
  inventoryTables,
  postedStockLedger,
  reversalOf,
  seedInventoryReturn,
  withConnection,
  writeReversal,
} from "../support/inventory-return-fixture.ts";
import { copyLedgerRows, ledgerAtVersion } from "../support/trade-invoice-list-fixture.ts";

type Db = Database.Database;
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const seededKinds =
  "count_shortage count_shortage_reversal count_surplus issue issue_reversal purchase_return purchase_return_reversal receipt sales_return sales_return_reversal";
let directory: string;
const sources = { trade: "", stock: "", counted: "" };

type Receipt = { sequence: number; journal_id: string };
const receiptSql = "SELECT sequence,journal_id FROM inventory_movements WHERE kind='receipt'";
/** The receipt every raw count row here borrows its journal from. */
const receiptOf = (db: Db) => db.prepare(receiptSql).get() as Receipt;
function withDb<T>(filename: string, work: (db: Db) => T): T {
  const db = new Database(filename);
  try {
    return work(db);
  } finally {
    db.close();
  }
}
/** Count c1 with lines BOLT (1) and NUT (2) and its approved event under `journal`. */
function approvedCount(db: Db, journal: string | null) {
  insertCountRow(db, "c1", "SC-000001");
  insertCountLineRow(db, "c1");
  insertCountLineRow(db, "c1", { lineNo: 2, product: "NUT" });
  insertCountEventRow(db, "c1", "approved", journal);
}
/** A movement of count c1 under a journal that may be null (D809). */
const countMovement = (db: Db, journal: string | null, changes = {}) =>
  insertCountMovementRow(db, "c1", "", { journal_id: journal, ...changes });
const layerSql =
  "INSERT INTO inventory_layers SELECT company_id,sequence,product_id,?,quantity_micros,cost_minor,quantity_micros,cost_minor FROM inventory_movements WHERE sequence=?";
const consumptionSql =
  "INSERT INTO inventory_consumptions SELECT company_id,sequence,?,?,quantity_micros,cost_minor FROM inventory_movements WHERE sequence=?";
const layerFrom = (db: Db, sequence: number) =>
  db.prepare(layerSql).run(INVENTORY_ACCOUNT, sequence);
const consumptionOf = (db: Db, sequence: number, layer: number) =>
  db.prepare(consumptionSql).run(layer, INVENTORY_ACCOUNT, sequence);

/** The 028 ledger of AC18 ②: invoice receipt and issues, both returns and reversals, a count. */
async function countedLedger(filename: string) {
  await withConnection(filename, async (db) => {
    const seeded = await seedInventoryReturn(db, { date: "2026-02-01", nextId: counter(100) });
    for (const made of [seeded.purchaseReturn, seeded.salesReturn])
      await writeReversal(db, reversalOf(made, "2026-02-02"));
  });
  withDb(filename, (db) => {
    const receipt = receiptOf(db);
    approvedCount(db, receipt.journal_id);
    const shortage = countMovement(db, receipt.journal_id);
    consumptionOf(db, shortage, receipt.sequence);
    const surplus = { kind: "count_surplus", product_id: "NUT", count_line_no: 2 };
    layerFrom(db, countMovement(db, receipt.journal_id, surplus));
    insertCountEventRow(db, "c1", "cancelled", receipt.journal_id);
    const reversal = { kind: "count_shortage_reversal", reverses_sequence: shortage };
    countMovement(db, receipt.journal_id, reversal);
  });
}

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv17a-migration-"));
  for (const name of ["trade", "stock", "counted"] as const)
    sources[name] = join(directory, `${name}.sqlite`);
  await postedTradeLedger(sources.trade);
  await postedStockLedger(sources.stock);
  await copyFile(sources.stock, sources.counted);
  await countedLedger(sources.counted);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A ledger at `version` holding every row of `source` (layer trigger suspended as in INV-09). */
async function olderCopy(source: string, version: number, name: string): Promise<string> {
  const filename = join(directory, `${name}.sqlite`);
  await ledgerAtVersion(filename, version);
  withDb(filename, (db) => {
    const trigger = "SELECT sql FROM sqlite_schema WHERE name='inventory_layers_receipt'";
    const sql = db.prepare(trigger).pluck().get() as string | undefined;
    if (sql) db.exec("DROP TRIGGER inventory_layers_receipt");
    copyLedgerRows(source, filename);
    if (sql) db.exec(sql);
  });
  return filename;
}
const layerTriggersSql =
  "SELECT name,sql FROM sqlite_schema WHERE tbl_name IN ('inventory_layers','inventory_consumptions') AND type='trigger' ORDER BY name";
const triggerSql = (filename: string) =>
  readOnly(filename, (db) => db.prepare(layerTriggersSql).all());
/** Both layer and consumption triggers still refuse an issue layer and a receipt consumption. */
function expectInventoryTriggers(filename: string) {
  withDb(filename, (db) => {
    const sequenceOf = (kind: string) =>
      db.prepare("SELECT sequence FROM inventory_movements WHERE kind=?").pluck().get(kind);
    const issue = Number(sequenceOf("issue"));
    const receipt = Number(sequenceOf("receipt"));
    expect(() => undone(db, () => layerFrom(db, issue))).toThrow(
      "inventory layer must start as its receipt or sales return",
    );
    expect(() => undone(db, () => consumptionOf(db, receipt, receipt))).toThrow(
      "inventory consumption must be an issue",
    );
  });
}

describe("029 upgrade paths", () => {
  it("full chain from 020", async () => {
    const filename = await olderCopy(sources.trade, 20, "full-chain");
    const productColumns = columnsOf(filename, "trade_products");
    const products = productTableRows(filename, productColumns);
    await migrated(filename);
    const after = productTableRows(filename, productColumns);
    expect(Object.fromEntries(Object.keys(products).map((t) => [t, after[t]]))).toEqual(products);
    expect(inventoryTables(filename)).toEqual(inventoryTables(sources.trade));
    expect(schemaObjects(filename)).toEqual(schemaObjects(sources.stock));
    expect(triggerSql(filename)).toEqual(triggerSql(sources.stock));
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("adjacent fidelity from 028", async () => {
    // A fixed 028, not latest - 1, so this populated rebuild still runs once 030 exists.
    const filename = await olderCopy(sources.counted, fxRevaluationMigrationVersion, "adjacent");
    expect(schemaVersion(filename)).toBe(fxRevaluationMigrationVersion);
    const objects = schemaObjects(filename);
    const before = inventoryTables(filename);
    const kinds = new Set(before.inventory_movements.map((row) => (row as { kind: string }).kind));
    expect([...kinds].sort().join(" ")).toBe(seededKinds);
    expect(columnsOf(filename, "inventory_movements")).toHaveLength(15);
    await migrated(filename);
    expect(inventoryTables(filename)).toEqual(before);
    expect(schemaObjects(filename)).toEqual(withFxUnrealizedStorage(objects));
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(pragmaChecks(filename)).toEqual(clean);
    expectInventoryTriggers(filename);
  });
});

/** A D809 rule: `write(db, journal, true)` is valid, `write(db, journal, false)` breaks it. */
interface ConstraintCase {
  readonly name: string;
  readonly error: string;
  readonly write: (db: Db, journal: string, valid: boolean) => void;
}
const checkFailed = "CHECK constraint failed";
const receiptCopySql =
  "INSERT INTO inventory_movements(company_id,kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,journal_id) SELECT company_id,kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,? FROM inventory_movements WHERE kind='receipt'";
const eventMismatch = "inventory count movement needs the count event of its journal";
/** Count c1 approved under `event`; returns the changes of a zero-cost shortage of it. */
function approvedZeroCount(db: Db, event: string | null) {
  approvedCount(db, event);
  return { cost_minor: 0 };
}
/** Count c1 approved without a journal and cancelled under `event`; returns a zero-cost reversal. */
function cancelledZeroCount(db: Db, event: string | null) {
  const shortage = countMovement(db, null, approvedZeroCount(db, null));
  insertCountEventRow(db, "c1", "cancelled", event);
  return { kind: "count_shortage_reversal", reverses_sequence: shortage, cost_minor: 0 };
}
/** The `step` event and its zero-cost movement must agree on the journal, or both lack one. */
function eventCase(step: "approval" | "cancellation", journaled: boolean): ConstraintCase {
  const event = journaled ? "a journaled" : "a journal-less";
  return {
    name: `${step}: ${event} event admits only movements of its journal`,
    error: eventMismatch,
    write: (db, journal, valid) => {
      const eventJournal = journaled ? journal : null;
      const otherJournal = journaled ? null : journal;
      const seed = step === "approval" ? approvedZeroCount : cancelledZeroCount;
      countMovement(db, valid ? eventJournal : otherJournal, seed(db, eventJournal));
    },
  };
}
const constraintCases: ConstraintCase[] = [
  {
    name: "a movement outside a count needs a journal",
    error: checkFailed,
    write: (db, journal, valid) => db.prepare(receiptCopySql).run(valid ? journal : null),
  },
  {
    name: "a count movement with cost needs a journal",
    error: checkFailed,
    write: (db, _journal, valid) => {
      approvedCount(db, null);
      countMovement(db, null, { cost_minor: valid ? 0 : 100 });
    },
  },
  ...(["approval", "cancellation"] as const).flatMap((step) => [
    eventCase(step, true),
    eventCase(step, false),
  ]),
];

describe("029 constraints", () => {
  let db: Db;
  let journal: string;
  beforeAll(async () => {
    const filename = join(directory, "constraints.sqlite");
    await copyFile(sources.stock, filename);
    db = new Database(filename);
    db.pragma("foreign_keys = ON");
    journal = receiptOf(db).journal_id;
  });
  afterAll(() => db?.close());

  it.for(constraintCases)("constraints $name", ({ error, write }) => {
    expect(() => undone(db, () => write(db, journal, true))).not.toThrow();
    expect(() => undone(db, () => write(db, journal, false))).toThrow(error);
  });
});

// INV-14 (INV-AC-46; design/inventory-design.md §16.7, D757, D758): migration 027 adds counts. It
// upgrades a ledger along both paths without changing a product or an inventory row, and every
// new constraint and trigger takes one valid and rejects one invalid write.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { countsMigrationVersion, latestMigrationVersion } from "../../src/storage/migrations.ts";
import {
  columnsOf,
  postedTradeLedger,
  pragmaChecks,
  productTableRows,
  schemaObjects,
  schemaVersion,
} from "../support/inventory-fixture.ts";
import {
  countCompany,
  insertCountEventRow,
  insertCountLineRow,
  insertCountMovementRow,
  insertCountRow,
  undone,
} from "../support/inventory-count-fixture.ts";
import { INVENTORY_ACCOUNT } from "../support/inventory-ledger.ts";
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

const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const countTables = ["inventory_count_events", "inventory_count_lines", "inventory_counts"];
let directory: string;
const sources = { trade: "", stock: "", returns: "" };
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv14-migration-"));
  Object.assign(sources, {
    trade: join(directory, "trade.sqlite"),
    stock: join(directory, "stock.sqlite"),
    returns: join(directory, "returns.sqlite"),
  });
  await postedTradeLedger(sources.trade);
  await postedStockLedger(sources.stock);
  await copyFile(sources.stock, sources.returns);
  await withConnection(sources.returns, async (db) => {
    const seeded = await seedInventoryReturn(db, { date: "2026-02-01", nextId: counter(100) });
    for (const made of [seeded.purchaseReturn, seeded.salesReturn])
      await writeReversal(db, reversalOf(made, "2026-02-02"));
  });
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A ledger at `version` holding every row of `source` (layer trigger suspended as in INV-09). */
async function olderCopy(source: string, version: number, name: string): Promise<string> {
  const filename = join(directory, `${name}.sqlite`);
  await ledgerAtVersion(filename, version);
  const db = new Database(filename);
  try {
    const trigger = "SELECT sql FROM sqlite_schema WHERE name='inventory_layers_receipt'";
    const sql = db.prepare(trigger).pluck().get() as string | undefined;
    if (sql) db.exec("DROP TRIGGER inventory_layers_receipt");
    copyLedgerRows(source, filename);
    if (sql) db.exec(sql);
  } finally {
    db.close();
  }
  return filename;
}
async function migrate(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}
const rowsOf = (filename: string, sql: string) => {
  const db = new Database(filename, { readonly: true });
  try {
    return db.prepare(sql).all();
  } finally {
    db.close();
  }
};

describe("027 upgrade paths", () => {
  it("full chain from 020", async () => {
    const filename = await olderCopy(sources.trade, 20, "full-chain");
    const productColumns = columnsOf(filename, "trade_products");
    const before = productTableRows(filename, productColumns);

    await migrate(filename);

    const after = productTableRows(filename, productColumns);
    expect(Object.fromEntries(Object.keys(before).map((t) => [t, after[t]]))).toEqual(before);
    expect(columnsOf(filename, "trade_products")).toEqual(
      expect.arrayContaining(["shrinkage_account", "overage_account"]),
    );
    for (const table of countTables) expect(rowsOf(filename, `SELECT * FROM ${table}`)).toEqual([]);
    expect(schemaObjects(filename)).toEqual(schemaObjects(sources.stock));
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("adjacent fidelity", async () => {
    const filename = await olderCopy(sources.returns, countsMigrationVersion - 1, "adjacent");
    const productColumns = columnsOf(filename, "trade_products");
    const movementColumns = columnsOf(filename, "inventory_movements").join(",");
    const products = productTableRows(filename, productColumns).trade_products;
    const before = inventoryTables(filename);
    const kinds = new Set(before.inventory_movements.map((row) => (row as { kind: string }).kind));
    expect([...kinds].sort()).toEqual(
      ["issue", "issue_reversal", "purchase_return", "purchase_return_reversal", "receipt"]
        .concat(["sales_return", "sales_return_reversal"])
        .sort(),
    );
    expect(before.inventory_layers.length).toBeGreaterThan(1);
    expect(before.inventory_consumptions.length).toBeGreaterThan(1);

    await migrate(filename);

    expect(inventoryTables(filename, movementColumns)).toEqual(before);
    expect(productTableRows(filename, productColumns).trade_products).toEqual(products);
    const added = (table: string, columns: string) =>
      rowsOf(filename, `SELECT DISTINCT ${columns} FROM ${table}`);
    expect(added("inventory_movements", "count_id,count_line_no")).toEqual([
      { count_id: null, count_line_no: null },
    ]);
    expect(added("trade_products", "shrinkage_account,overage_account")).toEqual([
      { shrinkage_account: null, overage_account: null },
    ]);
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(pragmaChecks(filename)).toEqual(clean);
  });
});

type Db = Database.Database;
/** The posted stock ledger and its receipt, whose journal every count event here names. */
interface Ledger {
  readonly db: Db;
  readonly receipt: { sequence: number; journal_id: string };
}
/** Count `id` of BOLT (line 1) and NUT (line 2) approved under the receipt's journal. */
function approvedCount({ db, receipt }: Ledger, id: string, number: string) {
  insertCountRow(db, id, number);
  insertCountLineRow(db, id);
  insertCountLineRow(db, id, { lineNo: 2, product: "NUT" });
  insertCountEventRow(db, id, "approved", receipt.journal_id);
}
const movement = (ledger: Ledger, id: string, changes = {}) =>
  insertCountMovementRow(ledger.db, id, ledger.receipt.journal_id, changes);
function layerOf(db: Db, sequence: number) {
  db.prepare(
    "INSERT INTO inventory_layers SELECT company_id,sequence,product_id,?,quantity_micros,cost_minor,quantity_micros,cost_minor FROM inventory_movements WHERE sequence=?",
  ).run(INVENTORY_ACCOUNT, sequence);
}
function consumption(db: Db, sequence: number, layer: number) {
  db.prepare(
    "INSERT INTO inventory_consumptions SELECT company_id,sequence,?,?,quantity_micros,cost_minor FROM inventory_movements WHERE sequence=?",
  ).run(layer, INVENTORY_ACCOUNT, sequence);
}

/** A §16.7 constraint: `write(ledger, true)` is valid, `write(ledger, false)` breaks it. */
interface ConstraintCase {
  readonly name: string;
  readonly error: string;
  readonly write: (ledger: Ledger, valid: boolean) => void;
}
const checkFailed = "CHECK constraint failed";
const immutable = countTables.flatMap((table) =>
  ["UPDATE", "DELETE"].map(
    (statement): ConstraintCase => ({
      name: `${statement} ${table}`,
      error: "immutable inventory evidence",
      write: (ledger, valid) => {
        approvedCount(ledger, "c1", "SC-000001");
        const sql =
          statement === "UPDATE" ? `UPDATE ${table} SET count_id=count_id` : `DELETE FROM ${table}`;
        if (!valid) ledger.db.exec(sql);
      },
    }),
  ),
);
const constraintCases: ConstraintCase[] = [
  {
    name: "count columns only on count kinds",
    error: checkFailed,
    write: (ledger, valid) => {
      approvedCount(ledger, "c1", "SC-000001");
      movement(ledger, "c1", valid ? {} : { kind: "issue" });
    },
  },
  {
    name: "invoice columns only without a count",
    error: checkFailed,
    write: (ledger, valid) => {
      approvedCount(ledger, "c1", "SC-000001");
      const [document] = ledger.db
        .prepare("SELECT document_id,line_id FROM inventory_movements WHERE sequence=?")
        .all(ledger.receipt.sequence) as { document_id: string; line_id: string }[];
      movement(ledger, "c1", valid ? {} : document);
    },
  },
  {
    name: "approved and rejected exclude each other",
    error: "inventory count is already approved or rejected",
    write: (ledger, valid) => {
      approvedCount(ledger, "c1", "SC-000001");
      if (!valid) insertCountEventRow(ledger.db, "c1", "rejected");
    },
  },
  {
    name: "cancelled follows approved",
    error: "inventory count must be approved before it is cancelled",
    write: ({ db }, valid) => {
      insertCountRow(db, "c1", "SC-000001");
      insertCountLineRow(db, "c1");
      if (valid) insertCountEventRow(db, "c1", "approved");
      insertCountEventRow(db, "c1", "cancelled");
    },
  },
  {
    name: "no line after an event",
    error: "inventory count lines are closed once the count has an event",
    write: ({ db }, valid) => {
      insertCountRow(db, "c1", "SC-000001");
      if (valid) insertCountLineRow(db, "c1");
      insertCountEventRow(db, "c1", "rejected");
      if (!valid) insertCountLineRow(db, "c1");
    },
  },
  {
    name: "a count movement needs the approved event of its journal",
    error: "inventory count movement needs the count event of its journal",
    write: (ledger, valid) => {
      insertCountRow(ledger.db, "c1", "SC-000001");
      insertCountLineRow(ledger.db, "c1");
      insertCountEventRow(ledger.db, "c1", "approved", valid ? ledger.receipt.journal_id : null);
      movement(ledger, "c1");
    },
  },
  {
    name: "a count movement moves its line product",
    error: "inventory count movement must move its count line product",
    write: (ledger, valid) => {
      approvedCount(ledger, "c1", "SC-000001");
      movement(ledger, "c1", { product_id: valid ? "BOLT" : "NUT" });
    },
  },
  {
    name: "a count reversal stays in its count",
    error: "inventory reversal must reverse a movement of its kind",
    write: (ledger, valid) => {
      for (const [id, number] of [
        ["c1", "SC-000001"],
        ["c2", "SC-000002"],
      ]) {
        approvedCount(ledger, id, number);
        insertCountEventRow(ledger.db, id, "cancelled", ledger.receipt.journal_id);
      }
      const shortage = movement(ledger, "c1");
      const kind = "count_shortage_reversal";
      movement(ledger, valid ? "c1" : "c2", { kind, reverses_sequence: shortage });
    },
  },
  {
    name: "only a stock product has shrinkage and overage accounts",
    error: checkFailed,
    write: ({ db }, valid) => {
      db.prepare("UPDATE trade_products SET shrinkage_account=? WHERE company_id=? AND code=?").run(
        ...[INVENTORY_ACCOUNT, countCompany, valid ? "BOLT" : "CONSULT"],
      );
    },
  },
  {
    name: "a count surplus starts a layer",
    error: "inventory layer must start as its receipt or sales return",
    write: (ledger, valid) => {
      approvedCount(ledger, "c1", "SC-000001");
      layerOf(
        ledger.db,
        movement(ledger, "c1", { kind: valid ? "count_surplus" : "count_shortage" }),
      );
    },
  },
  {
    name: "a count shortage consumes a layer",
    error: "inventory consumption must be an issue of the layer product and account",
    write: (ledger, valid) => {
      approvedCount(ledger, "c1", "SC-000001");
      const kind = valid ? "count_shortage" : "count_surplus";
      consumption(ledger.db, movement(ledger, "c1", { kind }), ledger.receipt.sequence);
    },
  },
  ...immutable,
];

describe("027 constraints", () => {
  let ledger: Ledger;
  beforeAll(async () => {
    const filename = join(directory, "constraints.sqlite");
    await copyFile(sources.stock, filename);
    const db = new Database(filename);
    db.pragma("foreign_keys = ON");
    const receipt = db
      .prepare("SELECT sequence,journal_id FROM inventory_movements WHERE kind='receipt'")
      .get() as Ledger["receipt"];
    ledger = { db, receipt };
  });
  afterAll(() => ledger?.db.close());

  it.for(constraintCases)("constraints $name", ({ error, write }) => {
    expect(() => undone(ledger.db, () => write(ledger, true))).not.toThrow();
    expect(() => undone(ledger.db, () => write(ledger, false))).toThrow(error);
  });
});

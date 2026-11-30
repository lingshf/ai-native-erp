// INV-09 (INV-AC-30; design/inventory-design.md §15.4, D657, D699, D700): migration 023 rebuilds
// inventory_movements. It upgrades a ledger along both paths without changing a product reference
// or an inventory row, every new constraint takes one valid and rejects one invalid row, and a
// failure halfway through the rebuild rolls the whole migration back.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSqliteStorage } from "../src/storage/index.ts";
import {
  latestMigrationVersion,
  migrateConnection,
  returnsMigrationVersion,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import {
  columnsOf,
  postedTradeLedger,
  pragmaChecks,
  productTableRows,
  schemaObjects,
  schemaVersion,
} from "./support/inventory-fixture.ts";
import { fixedId, INVENTORY_ACCOUNT } from "./support/inventory-ledger.ts";
import { inventoryTables, postedStockLedger } from "./support/inventory-return-fixture.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const predecessorVersion = returnsMigrationVersion - 1;
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };

let directory: string;
const sources = { trade: "", stock: "" };
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv09-migration-"));
  sources.trade = join(directory, "trade.sqlite");
  sources.stock = join(directory, "stock.sqlite");
  await postedTradeLedger(sources.trade);
  await postedStockLedger(sources.stock);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/**
 * A new ledger at `version` holding every row of `source`. A consumed layer no longer starts as
 * its receipt, so the 021 layer INSERT trigger is suspended for the copy and restored unchanged.
 */
async function olderCopy(source: string, version: number, name: string): Promise<string> {
  const filename = join(directory, `${name}.sqlite`);
  await ledgerAtVersion(filename, version);
  withoutTrigger(filename, "inventory_layers_receipt", () => copyLedgerRows(source, filename));
  return filename;
}
function withoutTrigger(filename: string, trigger: string, run: () => void): void {
  const db = new Database(filename);
  try {
    const sql = db
      .prepare("SELECT sql FROM sqlite_schema WHERE type='trigger' AND name=?")
      .pluck()
      .get(trigger) as string | undefined;
    if (sql) db.exec(`DROP TRIGGER ${trigger}`);
    run();
    if (sql) db.exec(sql);
  } finally {
    db.close();
  }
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

describe("D657 upgrade paths", () => {
  // 020 has no inventory tables yet, so the path starts from the posted ledger without stock.
  it("D657 full chain from 020", async () => {
    const filename = await olderCopy(sources.trade, 20, "full-chain");
    const productColumns = columnsOf(filename, "trade_products");
    const before = productTableRows(filename, productColumns);

    await migrate(filename);

    const after = productTableRows(filename, productColumns);
    const added = Object.keys(after).filter((table) => !(table in before));
    expect(Object.fromEntries(Object.keys(before).map((t) => [t, after[t]]))).toEqual(before);
    expect(added.filter((table) => after[table].length > 0)).toEqual([]);
    expect(added).toEqual(expect.arrayContaining(["inventory_movements", "inventory_layers"]));
    expect(columnsOf(filename, "inventory_movements")).toEqual(
      expect.arrayContaining(["credit_id", "source_sequence"]),
    );
    expect(schemaObjects(filename)).toEqual(schemaObjects(sources.stock));
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("D657 adjacent from 022 keeps stock", async () => {
    const filename = await olderCopy(sources.stock, predecessorVersion, "adjacent");
    const movementColumns = columnsOf(filename, "inventory_movements").join(",");
    const before = inventoryTables(filename);
    const kinds = before.inventory_movements.map((row) => (row as { kind: string }).kind);
    expect(kinds).toEqual(expect.arrayContaining(["receipt", "issue", "issue_reversal"]));
    expect(before.inventory_layers.length).toBeGreaterThan(0);
    expect(before.inventory_consumptions.length).toBeGreaterThan(0);

    await migrate(filename);

    expect(inventoryTables(filename, movementColumns)).toEqual(before);
    const returnColumns = inventoryTables(filename, "credit_id,source_sequence");
    expect(new Set(returnColumns.inventory_movements.map((row) => JSON.stringify(row)))).toEqual(
      new Set(['{"credit_id":null,"source_sequence":null}']),
    );
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(pragmaChecks(filename)).toEqual(clean);
  });
});

type Row = Record<string, unknown>;
const movementColumns = [
  "company_id",
  "kind",
  "product_id",
  "accounting_date",
  "document_id",
  "line_id",
  "quantity_micros",
  "cost_minor",
  "journal_id",
  "reverses_sequence",
  "credit_id",
  "source_sequence",
];
const namedValues = movementColumns.map((column) => `@${column}`);
const insertSql = `INSERT INTO inventory_movements(${movementColumns}) VALUES(${namedValues})`;

/** Inserts the movement `source` with `changes` on 2026-03-01; returns its sequence. */
function insertMovement(db: Database.Database, source: Row, changes: Row): number {
  const row = {
    ...source,
    accounting_date: "2026-03-01",
    reverses_sequence: null,
    credit_id: null,
    source_sequence: null,
    ...changes,
  };
  const values = Object.fromEntries(movementColumns.map((column) => [column, row[column]]));
  return Number(db.prepare(insertSql).run(values).lastInsertRowid);
}
/** A whole layer of `movement` (its quantity and cost) in `account`. */
function insertLayer(db: Database.Database, movement: number, account: string) {
  db.prepare(
    "INSERT INTO inventory_layers(company_id,sequence,product_id,inventory_account,original_quantity_micros,original_cost_minor,remaining_quantity_micros,remaining_cost_minor) SELECT company_id,sequence,product_id,?,quantity_micros,cost_minor,quantity_micros,cost_minor FROM inventory_movements WHERE sequence=?",
  ).run(account, movement);
}
/** Movement `movement` consuming all of its quantity and cost from layer `layer`. */
function insertConsumption(db: Database.Database, movement: number, layer: number) {
  const { changes } = db
    .prepare(
      "INSERT INTO inventory_consumptions(company_id,movement_sequence,layer_sequence,inventory_account,quantity_micros,cost_minor) SELECT m.company_id,m.sequence,l.sequence,l.inventory_account,m.quantity_micros,m.cost_minor FROM inventory_movements m JOIN inventory_layers l ON l.company_id=m.company_id AND l.sequence=? WHERE m.sequence=?",
    )
    .run(layer, movement);
  expect(changes).toBe(1);
}
/** The first movement of `kind` with its credit note registered as `credit` on its invoice. */
function withCredit(db: Database.Database, kind: string, credit: string): Row {
  const source = db
    .prepare("SELECT * FROM inventory_movements WHERE kind=? ORDER BY sequence LIMIT 1")
    .get(kind) as Row;
  db.prepare(
    "INSERT INTO trade_item_sources(company_id,item_id,kind,external_no,journal_id,original_id) VALUES(?,?,'credit',?,?,?)",
  ).run(source.company_id, credit, `CN-${credit.slice(-4)}`, source.journal_id, source.document_id);
  return { ...source, credit_id: credit };
}
/** Runs `write` and undoes it, rethrowing what it threw. */
function undone(db: Database.Database, write: () => void) {
  db.exec("SAVEPOINT attempt");
  try {
    write();
  } finally {
    db.exec("ROLLBACK TO attempt; RELEASE attempt");
  }
}
/**
 * Copies every non-inventory row of company `from` to `to` in one transaction, foreign keys
 * checked at commit. A table whose INSERT trigger reads rows not yet copied is retried after the
 * others; each failed statement rolls back alone. Rows an earlier copy's trigger already made
 * are skipped, and every table ends with as many rows in `to` as in `from`. Returns the copy's
 * id for an id unique across companies.
 */
function cloneCompany(db: Database.Database, from: string, to: string) {
  const tables = db
    .prepare(
      "SELECT t.name FROM sqlite_schema t WHERE t.type='table' AND t.name NOT LIKE 'inventory%' AND EXISTS (SELECT 1 FROM pragma_table_info(t.name) WHERE name='company_id') ORDER BY t.rowid",
    )
    .pluck()
    .all() as string[];
  const globalKeys = globalKeyColumns(db, tables);
  const firsts = freshFirstCharacters(db, globalKeys);
  db.transaction(() => {
    db.pragma("defer_foreign_keys = ON");
    let pending = tables;
    while (pending.length) {
      const failed = pending.filter(
        (table) => !copiedCompanyRows(db, table, globalKeys, { from, to, firsts }),
      );
      expect(failed.length, `cannot clone ${failed.join(", ")}`).toBeLessThan(pending.length);
      pending = failed;
    }
    const rows = (table: string, company: string) =>
      db.prepare(`SELECT count(*) FROM "${table}" WHERE company_id=?`).pluck().get(company);
    for (const table of tables) expect(rows(table, to), table).toBe(rows(table, from));
  })();
  return (id: string) => `${firsts.get(id[0] as string)}${id.slice(1)}`;
}
/**
 * Gives each first character of a `globalKeys` value its own character that no such value starts
 * with: swapping the first character this way is one-to-one and never meets an existing value.
 */
function freshFirstCharacters(db: Database.Database, globalKeys: ReadonlySet<string>) {
  const used = new Set<string>();
  for (const key of globalKeys) {
    const [table, column] = key.split(".");
    const starts = db
      .prepare(`SELECT DISTINCT substr("${column}",1,1) FROM "${table}"`)
      .pluck()
      .all() as (string | null)[];
    for (const start of starts) if (start) used.add(start);
  }
  const fresh = [..."ghijklmnopqrstuvwxyzGHIJKLMNOPQRSTUVWXYZ"].filter((c) => !used.has(c));
  expect(fresh.length, "free first characters").toBeGreaterThanOrEqual(used.size);
  return new Map([...used].map((first, index) => [first, fresh[index] as string]));
}
/**
 * Copies the rows of `table` in insertion order (journal seals chain their turnover); an INTEGER
 * PRIMARY KEY gets a new rowid and every `globalKeys` column its first character from `firsts`, so
 * ids unique across companies stay unique.
 */
const sqlText = (text: string) => `'${text.replaceAll("'", "''")}'`;
/** SQL for `column` with its first character swapped by `firsts`. */
function swapFirst(column: string, firsts: ReadonlyMap<string, string>) {
  if (!firsts.size) return `"${column}"`;
  const cases = [...firsts].map(([old, fresh]) => `WHEN ${sqlText(old)} THEN ${sqlText(fresh)}`);
  return `CASE substr("${column}",1,1) ${cases.join(" ")} END||substr("${column}",2)`;
}
function copiedCompanyRows(
  db: Database.Database,
  table: string,
  globalKeys: ReadonlySet<string>,
  { from, to, firsts }: { from: string; to: string; firsts: ReadonlyMap<string, string> },
) {
  const columns = db
    .prepare(
      "SELECT name FROM pragma_table_info(@table) WHERE NOT (pk=1 AND type='INTEGER' AND (SELECT count(*) FROM pragma_table_info(@table) WHERE pk>0)=1)",
    )
    .pluck()
    .all({ table }) as string[];
  const value = (column: string) => {
    if (column === "company_id") return "@to";
    if (globalKeys.has(`${table}.${column}`)) return swapFirst(column, firsts);
    return `"${column}"`;
  };
  const inOrder = db.prepare("SELECT wr FROM pragma_table_list(?)").pluck().get(table)
    ? ""
    : " ORDER BY rowid";
  try {
    db.prepare(
      `INSERT OR IGNORE INTO "${table}"(${columns.map((c) => `"${c}"`)}) SELECT ${columns.map(value)} FROM "${table}" WHERE company_id=@from${inOrder}`,
    ).run({ from, to });
    return true;
  } catch {
    return false;
  }
}
/**
 * `table.column` of every single-column UNIQUE text key but company_id, and of the columns whose
 * foreign key points at one. A receipt's key must also equal its idempotency key (a CHECK).
 */
function globalKeyColumns(db: Database.Database, tables: readonly string[]): Set<string> {
  const keys = new Set(tables.includes("receipts") ? ["receipts.receipt_key"] : []);
  for (const table of tables) {
    const unique = db
      .prepare(
        "SELECT min(c.name) FROM pragma_index_list(@table) i JOIN pragma_index_info(i.name) c JOIN pragma_table_info(@table) t ON t.name=c.name WHERE i.[unique] GROUP BY i.name HAVING count(*)=1 AND min(t.type)='TEXT' AND min(c.name)<>'company_id'",
      )
      .pluck()
      .all({ table }) as string[];
    for (const column of unique) keys.add(`${table}.${column}`);
  }
  for (const table of tables) {
    const links = db.prepare("SELECT * FROM pragma_foreign_key_list(?)").all(table) as {
      table: string;
      from: string;
      to: string;
    }[];
    for (const link of links) {
      if (keys.has(`${link.table}.${link.to}`)) keys.add(`${table}.${link.from}`);
    }
  }
  return keys;
}

interface Ledger {
  readonly db: Database.Database;
  /** The receipt and the first issue, each with its own credit note. */
  readonly receipt: Row;
  readonly issue: Row;
}
const purchaseReturn = ({ db, receipt }: Ledger, changes: Row = {}) =>
  insertMovement(db, receipt, {
    kind: "purchase_return",
    quantity_micros: 1_000_000,
    cost_minor: 200,
    credit_id: receipt.credit_id,
    source_sequence: receipt.sequence,
    ...changes,
  });
const salesReturn = ({ db, issue }: Ledger, changes: Row = {}) =>
  insertMovement(db, issue, {
    kind: "sales_return",
    quantity_micros: 1_000_000,
    cost_minor: 200,
    credit_id: issue.credit_id,
    source_sequence: issue.sequence,
    ...changes,
  });
const reversal = (ledger: Ledger, kind: string, reversed: number) => {
  const of = ledger.db
    .prepare("SELECT * FROM inventory_movements WHERE sequence=?")
    .get(reversed) as Row;
  return insertMovement(ledger.db, of, {
    kind,
    reverses_sequence: reversed,
    credit_id: of.credit_id,
  });
};

/** A §15.4 constraint: `write(ledger, true)` is a valid row, `write(ledger, false)` breaks it. */
interface ConstraintCase {
  readonly name: string;
  readonly error: string;
  readonly write: (ledger: Ledger, valid: boolean) => void;
}
const checkFailed = "CHECK constraint failed";
const constraintCases: ConstraintCase[] = [
  {
    name: "kind",
    error: checkFailed,
    // Without a credit or source: the return triggers fire before CHECK constraints.
    write: (ledger, valid) =>
      purchaseReturn(ledger, valid ? {} : { kind: "gift", credit_id: null, source_sequence: null }),
  },
  {
    name: "credit_id required",
    error: checkFailed,
    write: (ledger, valid) => purchaseReturn(ledger, valid ? {} : { credit_id: null }),
  },
  {
    name: "source_sequence required",
    error: checkFailed,
    write: (ledger, valid) => purchaseReturn(ledger, valid ? {} : { source_sequence: null }),
  },
  {
    name: "return source",
    error: "inventory return must come from a movement of its line",
    write: (ledger, valid) =>
      salesReturn(ledger, valid ? {} : { source_sequence: ledger.receipt.sequence }),
  },
  {
    name: "reversal kind",
    error: "inventory reversal must reverse a movement of its kind",
    write: (ledger, valid) =>
      reversal(
        ledger,
        "purchase_return_reversal",
        valid ? purchaseReturn(ledger) : salesReturn(ledger),
      ),
  },
  {
    name: "layer of a sales return",
    error: "inventory layer must start as its receipt or sales return",
    write: (ledger, valid) =>
      insertLayer(ledger.db, salesReturn(ledger), valid ? INVENTORY_ACCOUNT : "1000"),
  },
  {
    name: "consumption of a purchase return",
    error: "inventory consumption must be an issue of the layer product and account",
    write: (ledger, valid) => {
      const returned = salesReturn(ledger);
      insertLayer(ledger.db, returned, INVENTORY_ACCOUNT);
      const layer = valid ? Number(ledger.receipt.sequence) : returned;
      insertConsumption(ledger.db, purchaseReturn(ledger), layer);
    },
  },
];

describe("023 constraints", () => {
  let ledger: Ledger;
  beforeAll(async () => {
    const filename = join(directory, "constraints.sqlite");
    await copyFile(sources.stock, filename);
    const db = new Database(filename);
    db.pragma("foreign_keys = ON");
    ledger = {
      db,
      receipt: withCredit(db, "receipt", fixedId(901)),
      issue: withCredit(db, "issue", fixedId(902)),
    };
  });
  afterAll(() => ledger?.db.close());

  it.for(constraintCases)("023 constraints $name", ({ error, write }) => {
    const count = () => ledger.db.prepare("SELECT count(*) FROM inventory_movements").pluck().get();
    const before = count();
    expect(() => undone(ledger.db, () => write(ledger, true))).not.toThrow();
    expect(() => undone(ledger.db, () => write(ledger, false))).toThrow(error);
    expect(count()).toBe(before);
  });
});

// The clone helper itself: ids differing only in their first character, one of them the `2` an
// earlier fixed mapping used, all get distinct new first characters, so every row is copied.
it("cloneCompany keeps ids that clash with a fixed first character", () => {
  const db = new Database(":memory:");
  try {
    db.exec("CREATE TABLE entries (company_id TEXT NOT NULL, id TEXT NOT NULL UNIQUE)");
    const ids = ["2abc", "xabc", "0abc"];
    for (const id of ids) db.prepare("INSERT INTO entries VALUES('A',?)").run(id);
    const rekey = cloneCompany(db, "A", "B");
    const copied = db.prepare("SELECT id FROM entries WHERE company_id='B'").pluck().all();
    expect(copied.sort()).toEqual(ids.map(rekey).sort());
    expect(new Set([...ids, ...copied]).size).toBe(2 * ids.length);
  } finally {
    db.close();
  }
});

// Two companies with the same invoice, line, product and credit: the trigger, not the
// single-column foreign key, keeps a return's source in its own company. Foreign keys stay on.
it("023 return source other company", async () => {
  const filename = join(directory, "other-company.sqlite");
  await copyFile(sources.stock, filename);
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    const issue = withCredit(db, "issue", fixedId(903));
    const rekey = cloneCompany(db, "DEFAULT", "OTHER");
    const other = {
      ...issue,
      company_id: "OTHER",
      journal_id: rekey(String(issue.journal_id)),
    };
    const otherIssue = insertMovement(db, other, { kind: "issue" });
    const otherReturn = (source: unknown) =>
      insertMovement(db, other, {
        kind: "sales_return",
        credit_id: issue.credit_id,
        source_sequence: source,
      });
    const count = () => db.prepare("SELECT count(*) FROM inventory_movements").pluck().get();
    const before = count();

    expect(() => undone(db, () => otherReturn(otherIssue))).not.toThrow();
    expect(() => undone(db, () => otherReturn(issue.sequence))).toThrow(
      "inventory return must come from a movement of its line",
    );
    expect(count()).toBe(before);
  } finally {
    db.close();
  }
});

it("023 rolls back", async () => {
  const filename = await olderCopy(sources.stock, predecessorVersion, "rollback");
  const before = { objects: schemaObjects(filename), tables: inventoryTables(filename) };
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, true);
  const stop = new Error("stop after copying the movements");
  let copied = 0;
  try {
    await db.begin();
    // The rebuild runs up to its copy into inventory_movements_new, then fails.
    const halfway = migrateConnection({
      ...db,
      async script(sql) {
        if (!sql.includes("inventory_movements_new")) return db.script(sql);
        await db.script(sql.slice(0, sql.indexOf("DROP TABLE inventory_movements;")));
        const [row] = await db.query("SELECT count(*) AS n FROM inventory_movements_new");
        copied = Number(row.n);
        throw stop;
      },
    });
    await expect(halfway).rejects.toBe(stop);
    await db.rollback();
  } finally {
    await db.release();
    await backend.close();
  }

  expect(copied).toBe(before.tables.inventory_movements.length);
  expect(schemaVersion(filename)).toBe(predecessorVersion);
  expect(schemaObjects(filename)).toEqual(before.objects);
  expect(inventoryTables(filename)).toEqual(before.tables);
});

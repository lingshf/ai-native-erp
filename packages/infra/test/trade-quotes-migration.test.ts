// QUO-01: migration 021 adds the three quote tables and their immutability triggers, and nothing
// else; an 020 ledger upgrades in place and keeps its version rows and every existing row (D657).
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, test } from "vitest";
import { createSqliteStorage } from "../src/storage/index.ts";
import { latestMigrationVersion } from "../src/storage/migrations.ts";
import { ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const quoteTables = ["trade_quote_conversions", "trade_quote_lines", "trade_quotes"];
const added = [
  ...quoteTables.map((table) => `table:${table}`),
  ...quoteTables.flatMap((table) => [`trigger:${table}_no_delete`, `trigger:${table}_no_update`]),
].sort();

let directory: string;
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-quo01-migration-"));
});
afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

function readOnly<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}
const schemaObjects = (filename: string) =>
  readOnly(filename, (db) =>
    db
      .prepare(
        "SELECT type,name,sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY type,name",
      )
      .all(),
  ) as { type: string; name: string; sql: string | null }[];
const versions = (filename: string) =>
  readOnly(filename, (db) => db.prepare("SELECT * FROM schema_migrations ORDER BY version").all());

async function migrated(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}

test("021 upgrades an 020 ledger by adding only the quote tables and their triggers", async () => {
  const filename = join(directory, "020.sqlite");
  await ledgerAtVersion(filename, 20);
  const before = { objects: schemaObjects(filename), versions: versions(filename) };
  assert.equal(before.versions.length, 20);

  await migrated(filename);

  const after = schemaObjects(filename);
  const isNew = (object: { name: string }) => !before.objects.some((o) => o.name === object.name);
  assert.deepEqual(
    after.filter(isNew).map((object) => `${object.type}:${object.name}`),
    added,
  );
  assert.deepEqual(
    after.filter((object) => !isNew(object)),
    before.objects,
  );
  const upgraded = versions(filename);
  assert.equal(upgraded.length, latestMigrationVersion);
  assert.deepEqual(upgraded.slice(0, 20), before.versions);
});

const seed020 = `INSERT INTO tenants(tenant_id) VALUES('LOCAL');
INSERT INTO books(tenant_id,book_id) VALUES('LOCAL','LOCAL');
INSERT INTO companies(tenant_id,book_id,company_id) VALUES('LOCAL','LOCAL','F');
INSERT INTO ledger_companies(company_id,name,currency,scale,year,close_mode,revision) VALUES('F','Fictional','CNY',2,2026,'annual',1);
INSERT INTO accounts VALUES('F','1200','Receivables','ASSET','receivables','DEBIT','control','AR',NULL,0,1,0,1);
INSERT INTO accounts VALUES('F','6000','Revenue','REVENUE','sales','CREDIT','general',NULL,NULL,1,1,0,1);
INSERT INTO trade_profiles VALUES('F','REC','AR profile',1,1,'2026-01-01','2026-12-31','AR','1200','1200','1200','6000');
INSERT INTO trade_terms VALUES('F','N30','Net 30',1,1,'2026-01-01','2026-12-31',30,0,'0',0);
INSERT INTO trade_tax_codes VALUES('F','EX','Exempt',1,1,'2026-01-01','2026-12-31','exempt','[]','0',NULL,NULL);
INSERT INTO trade_products VALUES('F','GOODS','Goods',1,1,'2026-01-01','2026-12-31','service',NULL,'6000','["EX"]','{}');
INSERT INTO trade_parties VALUES('F','C1','Customer',1,1,'2026-01-01','2026-12-31','customer',NULL,'REC','N30','["EX"]','{}');
INSERT INTO trade_orders VALUES('F','SO-1','AR','C1','CNY','2026-02-01',0,'line','${"a".repeat(64)}','2026-02-01T08:00:00.000Z');
INSERT INTO trade_order_lines VALUES('F','SO-1','L1',1,'GOODS','EX','2','5.00','0','0',1000,0,1000);`;

/** Every row of every table except schema_migrations, keyed by table. */
const rowsByTable = (filename: string) =>
  readOnly(filename, (db) => {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name<>'schema_migrations' ORDER BY name",
      )
      .pluck()
      .all() as string[];
    const rows = (table: string) =>
      db
        .prepare(`SELECT * FROM "${table}"`)
        .all()
        .map((row) => JSON.stringify(row))
        .sort();
    return Object.fromEntries(tables.map((table) => [table, rows(table)]));
  });

test("D657: an 020 ledger with product-referencing orders upgrades with every row unchanged", async () => {
  const filename = join(directory, "020-seeded.sqlite");
  await ledgerAtVersion(filename, 20);
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    db.exec(seed020);
  } finally {
    db.close();
  }
  const before = rowsByTable(filename);
  assert.equal(before.trade_order_lines?.length, 1);

  await migrated(filename);

  const after = rowsByTable(filename);
  for (const table of quoteTables) assert.deepEqual([table, after[table]], [table, []]);
  for (const table of Object.keys(before))
    assert.deepEqual([table, after[table]], [table, before[table]]);
  readOnly(filename, (check) => {
    assert.deepEqual(check.pragma("foreign_key_check"), []);
    assert.equal(check.pragma("integrity_check", { simple: true }), "ok");
  });
});

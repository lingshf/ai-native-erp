// FX-02 acceptance 1 and 2 (FX-AC-17): migration 025 upgrades the §13.6 posted ledger along both
// paths of D657 without changing reconciliation, ageing or any existing row, backfills one
// accounting currency per company and reads the effective rate by primary key.
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSqliteStorage } from "../src/storage/index.ts";
import { effectiveFxRatesParameters, effectiveFxRatesSql } from "../src/storage/fx-rates.ts";
import { fxMigrationVersion, latestMigrationVersion } from "../src/storage/migrations.ts";
import { fxBaselineLedger, reportingOutputs } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import {
  copyLedgerRows,
  ledgerAtVersion,
  ledgerBefore,
} from "./support/trade-invoice-list-fixture.ts";

const emptyFxTables = ["fx_rates", "account_currencies", "fx_settings"];
type Columns = Record<string, string[]>;

let directory: string, source: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fx02-migration-"));
  source = join(directory, "baseline.sqlite");
  await fxBaselineLedger(source);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

function readOnly<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/** The columns of every user table except schema_migrations. */
const tableColumns = (filename: string): Columns =>
  readOnly(filename, (db) => {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name<>'schema_migrations' ORDER BY name",
      )
      .pluck()
      .all() as string[];
    const columns = db.prepare("SELECT name FROM pragma_table_info(?)").pluck();
    return Object.fromEntries(tables.map((table) => [table, columns.all(table) as string[]]));
  });

/** The sorted SHA-256 of every row of each table, read through the given columns only. */
const rowHashes = (filename: string, columns: Columns) =>
  readOnly(filename, (db) =>
    Object.fromEntries(
      Object.entries(columns).map(([table, names]) => [
        table,
        db
          .prepare(`SELECT ${names.map((name) => `"${name}"`).join(",")} FROM "${table}"`)
          .all()
          .map((row) => createHash("sha256").update(JSON.stringify(row)).digest("hex"))
          .sort(),
      ]),
    ),
  );

async function migrated(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}

/** Upgrades `filename` to the version before 025, which the adjacent path starts at. */
const untilFx = (filename: string) =>
  ledgerBefore(filename, "CREATE TABLE currencies", fxMigrationVersion - 1);

const companyCurrencies = (filename: string) =>
  readOnly(filename, (db) => ({
    companies: db
      .prepare("SELECT company_id, currency, scale FROM ledger_companies ORDER BY 1")
      .all(),
    currencies: db
      .prepare("SELECT company_id, code currency, scale FROM currencies ORDER BY 1")
      .all(),
  }));

/** Migrates the upgraded-to-024 ledger and checks everything both D657 paths share. */
async function upgradesUnchanged(filename: string): Promise<void> {
  const before = await reportingOutputs(filename);
  const columns = tableColumns(filename);
  const rows = rowHashes(filename, columns);
  expect(before.ageing.items.length).toBeGreaterThan(0);

  await migrated(filename);

  expect(await reportingOutputs(filename)).toEqual(before);
  expect(rowHashes(filename, columns)).toEqual(rows);
  expect(rowHashes(filename, tableColumns(filename))).toMatchObject(
    Object.fromEntries(emptyFxTables.map((table) => [table, []])),
  );
  const { companies, currencies } = companyCurrencies(filename);
  expect(currencies).toEqual(companies);
  expect(currencies.length).toBeGreaterThan(0);
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
}

describe("025 upgrades the §13.6 posted ledger", () => {
  it("along the adjacent path from the latest base version", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, fxMigrationVersion - 1);
    copyLedgerRows(source, filename);
    await upgradesUnchanged(filename);
  });

  it("along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(source, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await untilFx(filename);
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
  });
});

describe("the effective rate read", () => {
  it("seeks the primary key prefix without a full scan", async () => {
    const filename = join(directory, "plan.sqlite");
    await migrated(filename);
    const plan = readOnly(filename, (db) =>
      db
        .prepare(`EXPLAIN QUERY PLAN ${effectiveFxRatesSql}`)
        .all(...effectiveFxRatesParameters("DEFAULT", "spot", "USD", "2026-07-01"))
        .map((row) => (row as { detail: string }).detail),
    );
    expect(plan).toContainEqual(expect.stringContaining("USING PRIMARY KEY"));
    expect(plan.filter((step) => step.startsWith("SCAN"))).toEqual([]);
  });
});

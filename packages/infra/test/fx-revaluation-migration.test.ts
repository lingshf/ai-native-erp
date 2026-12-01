// FX-07 acceptance 1 (FX-AC-17): migration 028 adds the three empty revaluation tables and upgrades
// the §13.6 posted ledger along both D657 paths without changing reconciliation, ageing or any row;
// the new tables refuse UPDATE and DELETE.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  fxRevaluationMigrationVersion,
  latestMigrationVersion,
} from "../src/storage/migrations.ts";
import { fxBaselineLedger, reportingOutputs } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, rowHashes, tableColumns } from "./support/migration-rows.ts";
import {
  copyLedgerRows,
  ledgerAtVersion,
  ledgerBefore,
} from "./support/trade-invoice-list-fixture.ts";

const revaluationTables = [
  "fx_revaluation_runs",
  "fx_revaluation_lines",
  "fx_revaluation_journals",
];
const businessTables = [
  "journal_entries",
  "journal_lines",
  "open_items",
  "settlements",
  "receipts",
];
const emptyTables = Object.fromEntries(revaluationTables.map((table) => [table, []]));
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };

let directory: string, source: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fx07-migration-"));
  source = join(directory, "baseline.sqlite");
  await fxBaselineLedger(source);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Migrates a ledger one version before 028 and checks everything both D657 paths share. */
async function upgradesUnchanged(filename: string): Promise<void> {
  expect(schemaVersion(filename)).toBe(fxRevaluationMigrationVersion - 1);
  const before = await reportingOutputs(filename);
  const columns = tableColumns(filename);
  const rows = rowHashes(filename, columns);
  for (const table of businessTables) expect(rows[table]?.length).toBeGreaterThan(0);

  await migrated(filename);

  expect(await reportingOutputs(filename)).toEqual(before);
  expect(rowHashes(filename, columns)).toEqual(rows);
  expect(rowHashes(filename, tableColumns(filename))).toMatchObject(emptyTables);
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual(clean);
}

/** One valid row per table inside a transaction that is always rolled back. */
function withRevaluationRows(filename: string, check: (db: Database.Database) => void): void {
  const db = new Database(filename);
  db.pragma("foreign_keys = ON");
  try {
    db.exec("BEGIN");
    const { company_id: company, id: journal } = db
      .prepare("SELECT company_id,id FROM journal_entries ORDER BY sequence LIMIT 1")
      .get() as { company_id: string; id: string };
    db.prepare(
      `INSERT INTO fx_revaluation_runs VALUES(?,'run-1','items','2026-07-31','2026-07-31',1,NULL,1,
        '2026-08-01T00:00:00.000Z')`,
    ).run(company);
    db.prepare(
      `INSERT INTO fx_revaluation_lines VALUES(?,'run-1','item','item-1','USD',100,'closing',
        '2026-07-31',1,92000000,1,92,90,2)`,
    ).run(company);
    db.prepare("INSERT INTO fx_revaluation_journals VALUES(?,'run-1',?)").run(company, journal);
    check(db);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}

describe("028 fx revaluation tables", () => {
  it("exist empty on a new ledger", async () => {
    const filename = join(directory, "new.sqlite");
    await migrated(filename);
    const columns = tableColumns(filename);
    expect(Object.keys(columns)).toEqual(expect.arrayContaining(revaluationTables));
    expect(rowHashes(filename, columns)).toMatchObject(emptyTables);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("upgrade along the adjacent path from the latest base version", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, fxRevaluationMigrationVersion - 1);
    copyLedgerRows(source, filename);
    await upgradesUnchanged(filename);
  });

  it("upgrade along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(source, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await ledgerBefore(
      filename,
      "CREATE TABLE fx_revaluation_runs",
      fxRevaluationMigrationVersion - 1,
    );
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
  });

  it("refuse UPDATE and DELETE on every table", async () => {
    const filename = join(directory, "immutable.sqlite");
    await ledgerAtVersion(filename, fxRevaluationMigrationVersion - 1);
    copyLedgerRows(source, filename);
    await migrated(filename);
    withRevaluationRows(filename, (db) => {
      for (const table of revaluationTables) {
        expect(() => db.exec(`UPDATE ${table} SET run_id=run_id`)).toThrow(
          "immutable fx revaluation",
        );
        expect(() => db.exec(`DELETE FROM ${table}`)).toThrow("immutable fx revaluation");
      }
    });
  });
});

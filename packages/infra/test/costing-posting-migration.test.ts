// GL-COST-01 (D1049 ⑤) AC4: migration 036 is all-or-nothing, upgrades a 035 ledger with data without
// changing a row, and its three tables are immutable, unique per batch and period, and keep the
// accounting date inside the period.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  costingPostingMigrationVersion,
  latestMigrationVersion,
  migrateConnection,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import { fxBaselineLedger } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, rowHashes, tableColumns } from "./support/migration-rows.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const before036 = costingPostingMigrationVersion - 1;
const costingTables = ["costing_posting_runs", "costing_posting_lines", "costing_posting_journals"];
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const key = "a".repeat(64);

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-glcost01-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A ledger one version before 036 holding the baseline's journals and master data. */
async function ledgerAt035(name: string): Promise<string> {
  const filename = join(directory, name);
  await ledgerAtVersion(filename, before036);
  copyLedgerRows(baseline, filename);
  expect(schemaVersion(filename)).toBe(before036);
  return filename;
}

/** Runs the pending migrations in one transaction, failing right after 036's first table. */
async function migrateFailingInside036(filename: string): Promise<void> {
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, true);
  try {
    await db.begin();
    const failing = {
      ...db,
      async script(sql: string) {
        const at = sql.indexOf("CREATE TABLE costing_posting_lines");
        if (at < 0) return db.script(sql);
        await db.script(sql.slice(0, at));
        throw new Error("injected failure inside 036");
      },
    };
    await expect(migrateConnection(failing)).rejects.toThrow("injected failure inside 036");
    await db.rollback();
  } finally {
    await db.release();
    await backend.close();
  }
}

const runSql = "INSERT INTO costing_posting_runs VALUES(?,?,'jobCosting',?,?,?,'{}','{}',?,'t')";

/** One valid row per table inside a transaction that is always rolled back. */
function withCostingRows(filename: string, check: (db: Database.Database) => void): void {
  const db = new Database(filename);
  db.pragma("foreign_keys = ON");
  try {
    db.exec("BEGIN");
    const { company_id: company, id: journal } = db
      .prepare("SELECT company_id,id FROM journal_entries ORDER BY sequence LIMIT 1")
      .get() as { company_id: string; id: string };
    db.prepare(runSql).run(company, "run-1", "JC-1", "2026-11", "2026-11-30", key);
    db.prepare(
      "INSERT INTO costing_posting_lines VALUES(?,'run-1',1,'workInProcess','1410',100,0,'{}')",
    ).run(company);
    db.prepare("INSERT INTO costing_posting_journals VALUES(?,'run-1',?,'posting',?)").run(
      company,
      journal,
      key,
    );
    check(db);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}

describe("036 costing posting tables", () => {
  it("(a) leave a 035 ledger untouched when 036 fails part way", async () => {
    const filename = await ledgerAt035("failed.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);

    await migrateFailingInside036(filename);

    expect(schemaVersion(filename)).toBe(before036);
    expect(tableColumns(filename)).toEqual(columns);
    expect(rowHashes(filename, columns)).toEqual(rows);
    for (const table of costingTables) expect(columns[table]).toBeUndefined();
  });

  it("(b) upgrade a 035 ledger with journals and master data, every row kept", async () => {
    const filename = await ledgerAt035("adjacent.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);
    expect(rows.journal_entries?.length).toBeGreaterThan(0);
    expect(rows.accounts?.length).toBeGreaterThan(0);

    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(rowHashes(filename, columns)).toEqual(rows);
    const after = rowHashes(filename, tableColumns(filename));
    for (const table of costingTables) expect(after[table]).toEqual([]);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("(c) refuse UPDATE and DELETE on every table", async () => {
    const filename = await ledgerAt035("immutable.sqlite");
    await migrated(filename);
    withCostingRows(filename, (db) => {
      for (const table of costingTables) {
        expect(() => db.exec(`UPDATE ${table} SET run_id=run_id`)).toThrow(
          "immutable costing posting",
        );
        expect(() => db.exec(`DELETE FROM ${table}`)).toThrow("immutable costing posting");
      }
    });
  });

  it("(d) refuse a second run for the same company, source, batch and period", async () => {
    const filename = await ledgerAt035("unique.sqlite");
    await migrated(filename);
    withCostingRows(filename, (db) => {
      const company = db.prepare("SELECT company_id FROM costing_posting_runs").pluck().get();
      const insert = db.prepare(runSql);
      expect(() => insert.run(company, "run-2", "JC-1", "2026-11", "2026-11-15", key)).toThrow(
        /UNIQUE/,
      );
      expect(insert.run(company, "run-3", "JC-1", "2026-12", "2026-12-31", key).changes).toBe(1);
    });
  });

  it("(e) refuse an accounting date outside its period", async () => {
    const filename = await ledgerAt035("period.sqlite");
    await migrated(filename);
    withCostingRows(filename, (db) => {
      const company = db.prepare("SELECT company_id FROM costing_posting_runs").pluck().get();
      const insert = db.prepare(runSql);
      expect(() => insert.run(company, "run-4", "JC-2", "2026-11", "2026-12-01", key)).toThrow(
        /CHECK/,
      );
    });
  });
});

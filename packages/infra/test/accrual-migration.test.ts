// FG32-B (D1208) AC4: migration 039 is all-or-nothing, upgrades a 038 ledger with data without
// changing a row, enforces its CHECK and UNIQUE constraints, keeps both tables immutable, and
// refuses a settlement without its A → R (or V) `reverse` edge or dated against its outcome (§6 a–e).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  accrualMigrationVersion,
  latestMigrationVersion,
  migrateConnection,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import {
  type accrualRow,
  insertAccrual,
  insertJournal,
  insertSettlement,
  withAccrualRows,
} from "./support/accrual-rows.ts";
import { fxBaselineLedger } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, rowHashes, tableColumns } from "./support/migration-rows.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const before039 = accrualMigrationVersion - 1;
const accrualTables = ["accruals", "accrual_settlements"];
const MAX = Number.MAX_SAFE_INTEGER;

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fg32b-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A ledger one version before 039 holding the baseline's journals and master data. */
async function ledgerAt038(name: string): Promise<string> {
  const filename = join(directory, name);
  await ledgerAtVersion(filename, before039);
  copyLedgerRows(baseline, filename);
  expect(schemaVersion(filename)).toBe(before039);
  return filename;
}

async function ledgerAt039(name: string): Promise<string> {
  const filename = await ledgerAt038(name);
  await migrated(filename);
  return filename;
}

/** Runs the pending migrations in one transaction, failing right after 039's first table. */
async function migrateFailingInside039(filename: string): Promise<void> {
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, true);
  try {
    await db.begin();
    const failing = {
      ...db,
      async script(sql: string) {
        const at = sql.indexOf("CREATE TABLE accrual_settlements");
        if (at < 0) return db.script(sql);
        await db.script(sql.slice(0, at));
        throw new Error("injected failure inside 039");
      },
    };
    await expect(migrateConnection(failing)).rejects.toThrow("injected failure inside 039");
    await db.rollback();
  } finally {
    await db.release();
    await backend.close();
  }
}

describe("039 accrual tables", () => {
  it("(a) leave a 038 ledger untouched when 039 fails part way", async () => {
    const filename = await ledgerAt038("failed.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);

    await migrateFailingInside039(filename);

    expect(schemaVersion(filename)).toBe(before039);
    expect(tableColumns(filename)).toEqual(columns);
    expect(rowHashes(filename, columns)).toEqual(rows);
    for (const table of accrualTables) expect(columns[table]).toBeUndefined();
  });

  it("(b) upgrade a 038 ledger with journals and master data, every row kept", async () => {
    const filename = await ledgerAt038("adjacent.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);
    expect(rows.journal_entries?.length).toBeGreaterThan(0);

    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(schemaVersion(filename)).toBe(accrualMigrationVersion);
    expect(rowHashes(filename, columns)).toEqual(rows);
    const after = rowHashes(filename, tableColumns(filename));
    for (const table of accrualTables) expect(after[table]).toEqual([]);
    expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
  });

  it("(c) enforce the accrual's CHECK and UNIQUE constraints", async () => {
    const filename = await ledgerAt039("accrual-checks.sqlite");
    withAccrualRows(filename, (db, company) => {
      const insert = (label: string, overrides: Partial<typeof accrualRow> & { entry?: string }) =>
        insertAccrual(db, company, label, { entry: label, ...overrides });
      expect(() => insertAccrual(db, company, "accrual", { entry: "other" })).toThrow(/UNIQUE/);
      expect(() => insertAccrual(db, company, "second")).toThrow(/UNIQUE/);
      expect(() => insert("kind", { kind: "prepaid" })).toThrow(/CHECK/);
      expect(() => insert("blank-name", { name: "  " })).toThrow(/CHECK/);
      expect(() => insert("padded-name", { name: " Gas" })).toThrow(/CHECK/);
      expect(() => insert("empty-basis", { basis: "" })).toThrow(/CHECK/);
      expect(() => insert("long-basis", { basis: "x".repeat(201) })).toThrow(/CHECK/);
      expect(() => insert("zero", { amount: 0 })).toThrow(/CHECK/);
      expect(() => insert("over", { amount: MAX + 1 })).toThrow(/CHECK/);
      expect(() => insert("month-13", { period: "2026-13" })).toThrow(/CHECK/);
      expect(() => insert("accrual-date", { accrualDate: "2026-01-30" })).toThrow(/CHECK/);
      expect(() => insert("reversal-date", { reversalDate: "2026-01-31" })).toThrow(/CHECK/);
      expect(() => insert("same-accounts", { pl: "2241" })).toThrow(/CHECK/);
      const december = { period: "2026-12", accrualDate: "2026-12-31", reversalDate: "2027-01-01" };
      expect(insert("december", december).changes).toBe(1);
      const leap = { period: "2028-02", accrualDate: "2028-02-29", reversalDate: "2028-03-01" };
      expect(insert("leap", { ...leap, amount: MAX }).changes).toBe(1);
    });
  });

  it("(c) settle an accrual once, with an outcome of its two", async () => {
    const filename = await ledgerAt039("settlement-checks.sqlite");
    withAccrualRows(filename, (db, company) => {
      const reverse = { label: "A", operation: "reverse" as const };
      insertJournal(db, company, "R", "2026-02-01", reverse);
      insertJournal(db, company, "V", "2026-01-31", reverse);
      const settle = (outcome: string, entry: string) =>
        insertSettlement(db, company, { accrual: "accrual", outcome, entry });
      // V passes the source trigger (dated A's own day), so only the outcome CHECK refuses it.
      expect(() => settle("undone", "V")).toThrow(/CHECK/);
      expect(settle("reversed", "R").changes).toBe(1);
      expect(() => settle("voided", "V")).toThrow(/UNIQUE|PRIMARY/);
    });
  });

  it("(d) refuse UPDATE and DELETE on both tables", async () => {
    const filename = await ledgerAt039("immutable.sqlite");
    withAccrualRows(filename, (db, company) => {
      insertJournal(db, company, "R", "2026-02-01", { label: "A", operation: "reverse" });
      insertSettlement(db, company, { accrual: "accrual", outcome: "reversed", entry: "R" });
      for (const table of accrualTables) {
        expect(() => db.exec(`UPDATE ${table} SET company_id=company_id`)).toThrow(
          "immutable accrual",
        );
        expect(() => db.exec(`DELETE FROM ${table}`)).toThrow("immutable accrual");
      }
    });
  });

  it("(e) refuse a settlement without its reverse edge or dated against its outcome", async () => {
    const filename = await ledgerAt039("source.sqlite");
    withAccrualRows(filename, (db, company) => {
      const settle = (outcome: string, entry: string) =>
        insertSettlement(db, company, { accrual: "accrual", outcome, entry });
      const refused = "accrual settlement without source";
      insertJournal(db, company, "loose", "2026-02-01");
      expect(() => settle("reversed", "loose")).toThrow(refused);
      insertJournal(db, company, "replaced", "2026-02-01", { label: "A", operation: "replace" });
      expect(() => settle("reversed", "replaced")).toThrow(refused);
      insertJournal(db, company, "late", "2026-02-02", { label: "A", operation: "reverse" });
      expect(() => settle("reversed", "late")).toThrow(refused);
      insertJournal(db, company, "void", "2026-01-31", { label: "A", operation: "reverse" });
      expect(() => settle("reversed", "void")).toThrow(refused);
      insertJournal(db, company, "R", "2026-02-01", { label: "A", operation: "reverse" });
      expect(() => settle("voided", "R")).toThrow(refused);
      expect(settle("voided", "void").changes).toBe(1);
    });
  });
});

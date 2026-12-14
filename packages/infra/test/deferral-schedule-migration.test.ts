// FG32-A (D1197) AC4: migration 038 is all-or-nothing, upgrades a 037 ledger with data without
// changing a row, enforces its CHECK and UNIQUE constraints, keeps every table immutable, and
// numbers a period's postings 1, 2, … with at most one standing at a time (§8 a–e).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  deferralScheduleMigrationVersion,
  latestMigrationVersion,
  migrateConnection,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import { id } from "./support/bank-statement-rows.ts";
import {
  type deferralSchedule,
  insertPosting,
  insertReversal,
  insertSchedule,
  withDeferralRows,
} from "./support/deferral-schedule-rows.ts";
import { fxBaselineLedger } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, rowHashes, tableColumns } from "./support/migration-rows.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const before038 = deferralScheduleMigrationVersion - 1;
const deferralTables = [
  "deferral_schedules",
  "deferral_schedule_lines",
  "deferral_postings",
  "deferral_reversals",
];
const MAX = Number.MAX_SAFE_INTEGER;

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fg32a-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A ledger one version before 038 holding the baseline's journals and master data. */
async function ledgerAt037(name: string): Promise<string> {
  const filename = join(directory, name);
  await ledgerAtVersion(filename, before038);
  copyLedgerRows(baseline, filename);
  expect(schemaVersion(filename)).toBe(before038);
  return filename;
}

async function ledgerAt038(name: string): Promise<string> {
  const filename = await ledgerAt037(name);
  await migrated(filename);
  return filename;
}

/** Runs the pending migrations in one transaction, failing right after 038's first table. */
async function migrateFailingInside038(filename: string): Promise<void> {
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, true);
  try {
    await db.begin();
    const failing = {
      ...db,
      async script(sql: string) {
        const at = sql.indexOf("CREATE TABLE deferral_schedule_lines");
        if (at < 0) return db.script(sql);
        await db.script(sql.slice(0, at));
        throw new Error("injected failure inside 038");
      },
    };
    await expect(migrateConnection(failing)).rejects.toThrow("injected failure inside 038");
    await db.rollback();
  } finally {
    await db.release();
    await backend.close();
  }
}

describe("038 deferral schedule tables", () => {
  it("(a) leave a 037 ledger untouched when 038 fails part way", async () => {
    const filename = await ledgerAt037("failed.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);

    await migrateFailingInside038(filename);

    expect(schemaVersion(filename)).toBe(before038);
    expect(tableColumns(filename)).toEqual(columns);
    expect(rowHashes(filename, columns)).toEqual(rows);
    for (const table of deferralTables) expect(columns[table]).toBeUndefined();
  });

  it("(b) upgrade a 037 ledger with journals and master data, every row kept", async () => {
    const filename = await ledgerAt037("adjacent.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);
    expect(rows.journal_entries?.length).toBeGreaterThan(0);

    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(rowHashes(filename, columns)).toEqual(rows);
    const after = rowHashes(filename, tableColumns(filename));
    for (const table of deferralTables) expect(after[table]).toEqual([]);
    expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
  });

  it("(c) enforce the schedule's CHECK and UNIQUE constraints", async () => {
    const filename = await ledgerAt038("schedule-checks.sqlite");
    withDeferralRows(filename, (db, company) => {
      const insert = (label: string, overrides: Partial<typeof deferralSchedule>) =>
        insertSchedule(db, company, label, overrides);
      expect(() => insert("schedule", {})).toThrow(/UNIQUE/);
      expect(() => insert("kind", { kind: "accrued" })).toThrow(/CHECK/);
      expect(() => insert("method", { method: "weekly" })).toThrow(/CHECK/);
      expect(() => insert("blank-name", { name: "  " })).toThrow(/CHECK/);
      expect(() => insert("zero-total", { total: 0 })).toThrow(/CHECK/);
      expect(() => insert("total-over", { total: MAX + 1 })).toThrow(/CHECK/);
      expect(() => insert("end-before-start", { end: "2025-12-31" })).toThrow(/CHECK/);
      expect(() => insert("121-periods", { periods: 121 })).toThrow(/CHECK/);
      expect(() => insert("same-accounts", { pl: "1123" })).toThrow(/CHECK/);
      expect(insert("total-max", { total: MAX }).changes).toBe(1);
      const line = db.prepare("INSERT INTO deferral_schedule_lines VALUES(?,?,?,?,?,?)");
      const schedule = id("schedule");
      expect(() => line.run(company, schedule, "2026-04", 4, 1, -1)).toThrow(/CHECK/);
      expect(() => line.run(company, schedule, "2026-13", 4, 1, 0)).toThrow(/CHECK/);
      expect(() => line.run(company, schedule, "2026-04", 1, 1, 0)).toThrow(/UNIQUE/);
    });
  });

  it("(c) refuse a posting dated outside its period, or a journal posted twice", async () => {
    const filename = await ledgerAt038("posting-checks.sqlite");
    withDeferralRows(filename, (db, company) => {
      const outside = { period: "2026-01", attempt: 1, label: "J1", date: "2026-02-28" };
      expect(() => insertPosting(db, company, outside)).toThrow(/CHECK/);
      insertPosting(db, company, { period: "2026-01", attempt: 1, label: "J1" });
      const sameEntry = { period: "2026-02", attempt: 1, label: "J1" };
      expect(() => insertPosting(db, company, sameEntry)).toThrow(/UNIQUE/);
      insertReversal(db, company, { period: "2026-01", attempt: 1, label: "R1" });
      const twice = { period: "2026-01", attempt: 1, label: "R2" };
      expect(() => insertReversal(db, company, twice)).toThrow(/UNIQUE|PRIMARY/);
    });
  });

  it("(d) refuse UPDATE and DELETE on every table", async () => {
    const filename = await ledgerAt038("immutable.sqlite");
    withDeferralRows(filename, (db, company) => {
      insertPosting(db, company, { period: "2026-01", attempt: 1, label: "J1" });
      insertReversal(db, company, { period: "2026-01", attempt: 1, label: "R1" });
      for (const table of deferralTables) {
        expect(() => db.exec(`UPDATE ${table} SET company_id=company_id`)).toThrow(
          "immutable deferral schedule",
        );
        expect(() => db.exec(`DELETE FROM ${table}`)).toThrow("immutable deferral schedule");
      }
    });
  });

  it("(e) number a period's postings with one standing at a time", async () => {
    const filename = await ledgerAt038("attempts.sqlite");
    withDeferralRows(filename, (db, company) => {
      const post = (attempt: number, label: string) =>
        insertPosting(db, company, { period: "2026-01", attempt, label });
      expect(() => post(2, "J0")).toThrow("deferral posting conflict");
      expect(post(1, "J1").changes).toBe(1);
      expect(() => post(2, "J2")).toThrow("deferral posting conflict");
      insertReversal(db, company, { period: "2026-01", attempt: 1, label: "R1" });
      expect(() => post(3, "J3")).toThrow("deferral posting conflict");
      expect(post(2, "J2").changes).toBe(1);
    });
  });
});

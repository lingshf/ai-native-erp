// FG26 (D1178) AC4: migration 037 is all-or-nothing, upgrades a 036 ledger with data without
// changing a row, enforces its CHECK and UNIQUE constraints, keeps every table immutable, and its
// `bank_valid_matches` view and two triggers replay fg26-verify.py's validity and re-match cases.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  bankStatementMigrationVersion,
  latestMigrationVersion,
  migrateConnection,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import { BankMatchLedger } from "./support/bank-match-ledger.ts";
import { replayMatchValidity } from "./support/bank-match-replays.ts";
import {
  fillEveryTable,
  id,
  insertStatement,
  type march,
  withBankRows,
} from "./support/bank-statement-rows.ts";
import { fxBaselineLedger } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, rowHashes, tableColumns } from "./support/migration-rows.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const before037 = bankStatementMigrationVersion - 1;
const bankTables = [
  "bank_accounts",
  "bank_statements",
  "bank_statement_lines",
  "bank_adjustments",
  "bank_adjustment_reversals",
  "bank_matches",
  "bank_match_events",
  "bank_statement_events",
];
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const MAX = Number.MAX_SAFE_INTEGER;

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fg26-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A ledger one version before 037 holding the baseline's journals and master data. */
async function ledgerAt036(name: string): Promise<string> {
  const filename = join(directory, name);
  await ledgerAtVersion(filename, before037);
  copyLedgerRows(baseline, filename);
  expect(schemaVersion(filename)).toBe(before037);
  return filename;
}

async function ledgerAt037(name: string): Promise<string> {
  const filename = await ledgerAt036(name);
  await migrated(filename);
  return filename;
}

/** Runs the pending migrations in one transaction, failing right after 037's first table. */
async function migrateFailingInside037(filename: string): Promise<void> {
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, true);
  try {
    await db.begin();
    const failing = {
      ...db,
      async script(sql: string) {
        const at = sql.indexOf("CREATE TABLE bank_statements");
        if (at < 0) return db.script(sql);
        await db.script(sql.slice(0, at));
        throw new Error("injected failure inside 037");
      },
    };
    await expect(migrateConnection(failing)).rejects.toThrow("injected failure inside 037");
    await db.rollback();
  } finally {
    await db.release();
    await backend.close();
  }
}

describe("037 bank statement tables", () => {
  it("(a) leave a 036 ledger untouched when 037 fails part way", async () => {
    const filename = await ledgerAt036("failed.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);

    await migrateFailingInside037(filename);

    expect(schemaVersion(filename)).toBe(before037);
    expect(tableColumns(filename)).toEqual(columns);
    expect(rowHashes(filename, columns)).toEqual(rows);
    for (const table of bankTables) expect(columns[table]).toBeUndefined();
  });

  it("(b) upgrade a 036 ledger with journals and master data, every row kept", async () => {
    const filename = await ledgerAt036("adjacent.sqlite");
    const columns = tableColumns(filename);
    const rows = rowHashes(filename, columns);
    expect(rows.journal_entries?.length).toBeGreaterThan(0);

    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(rowHashes(filename, columns)).toEqual(rows);
    const after = rowHashes(filename, tableColumns(filename));
    for (const table of bankTables) expect(after[table]).toEqual([]);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("(c) enforce the CHECK and UNIQUE constraints", async () => {
    const filename = await ledgerAt037("constraints.sqlite");
    withBankRows(filename, (db, company) => {
      const april = { start: "2026-04-01", end: "2026-04-30" };
      expect(() => insertStatement(db, company, "again", "2026-03", april)).toThrow(/UNIQUE/);
      const insert = (label: string, overrides: Partial<typeof march>) =>
        insertStatement(db, company, label, label, overrides);
      expect(() => insert("end-before-start", { end: "2026-02-28" })).toThrow(/CHECK/);
      expect(() => insert("no-lines", { lines: 0 })).toThrow(/CHECK/);
      expect(() => insert("2001-lines", { lines: 2001 })).toThrow(/CHECK/);
      expect(() => insert("opening-over", { opening: MAX + 1 })).toThrow(/CHECK/);
      expect(insert("opening-max", { opening: -MAX }).changes).toBe(1);
      const code = db.prepare("SELECT account_code FROM bank_accounts").pluck().get();
      const account = db.prepare("INSERT INTO bank_accounts VALUES(?,?,?,'Other',?,'t')");
      expect(() => account.run(company, id("account-2"), code, id("key-2"))).toThrow(/UNIQUE/);
      const line = db.prepare(
        "INSERT INTO bank_statement_lines VALUES(?,?,2,'2026-03-03',?,'','','B-2')",
      );
      expect(() => line.run(company, id("statement"), 0)).toThrow(/CHECK/);
    });
  });

  it("(c) refuse a match over 3 days apart unless confirmed, and any actor but LOCAL", async () => {
    const filename = await ledgerAt037("match-checks.sqlite");
    withBankRows(
      filename,
      (db, company) => {
        const insert = db.prepare(
          "INSERT INTO bank_matches VALUES(?,?,?,1,'J1',1,'manual',NULL,?,?,?,'t')",
        );
        const statement = id("statement");
        expect(() => insert.run(company, id("m1"), statement, 4, 0, "LOCAL")).toThrow(/CHECK/);
        expect(() => insert.run(company, id("m2"), statement, 0, 0, "AI")).toThrow(/CHECK/);
        expect(insert.run(company, id("m3"), statement, 4, 1, "LOCAL").changes).toBe(1);
      },
      false,
    );
  });

  it("(d) refuse UPDATE and DELETE on every table", async () => {
    const filename = await ledgerAt037("immutable.sqlite");
    withBankRows(
      filename,
      (db, company) => {
        fillEveryTable(db, company);
        for (const table of bankTables) {
          expect(() => db.exec(`UPDATE ${table} SET company_id=company_id`)).toThrow(
            "immutable bank statement",
          );
          expect(() => db.exec(`DELETE FROM ${table}`)).toThrow("immutable bank statement");
        }
      },
      false,
    );
  });

  it("(e) replay match validity and re-matching (L1, L6, L8, L9, L3)", async () => {
    const filename = await ledgerAt037("validity.sqlite");
    withBankRows(
      filename,
      (db, company) => {
        const ledger = new BankMatchLedger(
          db,
          company,
          { 1: 1_200_000, 3: -80_000, 6: -3_500, 8: 100_000, 9: 50_000 },
          { B1: 1_200_000, B1b: 1_200_000, B3: -80_000, B4: -80_000, B9: 99_999, B11: 49_999 },
        );
        replayMatchValidity(ledger);
      },
      false,
    );
  });
});

// FG26 (D1178) AC4: migration 037 is all-or-nothing, upgrades a 036 ledger with data without
// changing a row, enforces its CHECK and UNIQUE constraints, keeps every table immutable, and its
// `bank_valid_matches` view and two triggers replay fg26-verify.py's validity and re-match cases.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  bankStatementMigrationVersion,
  latestMigrationVersion,
  migrateConnection,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import { BankMatchLedger } from "./support/bank-match-ledger.ts";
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
const id = (label: string) => label.padEnd(36, "-");
const sha = "a".repeat(64);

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

const statementSql = "INSERT INTO bank_statements VALUES(?,?,?,?,?,?,?,?,?,?,?,NULL,'t')";
const march = { start: "2026-03-01", end: "2026-03-31", opening: 0, closing: 100, lines: 1 };

/** A statement on the seeded account; `label` names its id and command key. */
function insertStatement(
  db: Database.Database,
  company: string,
  label: string,
  number: string,
  overrides: Partial<typeof march> = {},
) {
  const { start, end, opening, closing, lines } = { ...march, ...overrides };
  return db
    .prepare(statementSql)
    .run(
      company,
      id(label),
      id("account"),
      number,
      start,
      end,
      opening,
      closing,
      sha,
      id(label),
      lines,
    );
}

/** One bank account, statement and line inside a transaction that is always rolled back. */
function withBankRows(
  filename: string,
  check: (db: Database.Database, company: string) => void,
  foreignKeys = true,
): void {
  const db = new Database(filename);
  db.pragma(`foreign_keys = ${foreignKeys ? "ON" : "OFF"}`);
  try {
    db.exec("BEGIN");
    const { company_id: company, code } = db
      .prepare("SELECT company_id,code FROM accounts ORDER BY company_id,code LIMIT 1")
      .get() as { company_id: string; code: string };
    db.prepare("INSERT INTO bank_accounts VALUES(?,?,?,'Main',?,'t')").run(
      company,
      id("account"),
      code,
      id("account-key"),
    );
    insertStatement(db, company, "statement", "2026-03");
    db.prepare("INSERT INTO bank_statement_lines VALUES(?,?,1,'2026-03-02',100,'','','B-1')").run(
      company,
      id("statement"),
    );
    check(db, company);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}

/** One row in each of the five tables the seed leaves empty (foreign keys off); the match comes
 * first because a live adjustment on the line would block it. */
function fillEveryTable(db: Database.Database, company: string): void {
  const statement = id("statement");
  db.prepare("INSERT INTO bank_matches VALUES(?,?,?,1,'J1',1,'manual',NULL,0,0,'LOCAL','t')").run(
    company,
    id("match"),
    statement,
  );
  db.prepare("INSERT INTO bank_match_events VALUES(?,?,1,'unmatched','t')").run(
    company,
    id("match"),
  );
  db.prepare("INSERT INTO bank_adjustments VALUES(?,?,?,1,'fee','1002','A1',?)").run(
    company,
    id("adjustment"),
    statement,
    sha,
  );
  db.prepare("INSERT INTO bank_adjustment_reversals VALUES(?,?,'R1',?)").run(
    company,
    id("adjustment"),
    sha,
  );
  db.prepare(
    "INSERT INTO bank_statement_events VALUES(?,?,1,'voided',NULL,NULL,NULL,NULL,'t')",
  ).run(company, statement);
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
        replayOriginalReversed(ledger);
        replayAdjustmentReversed(ledger);
        replayCorrectionReversed(ledger);
        replayCorrectionOriginalReversed(ledger);
        replayOrdinaryUnmatch(ledger);
      },
      false,
    );
  });
});

/** L1: the original voucher is reversed by its own module, then the line re-matches B1b. */
function replayOriginalReversed(ledger: BankMatchLedger): void {
  expect(ledger.match(1, "B1", "amountDate")).toBe("ok");
  expect(ledger.match(1, "B1b", "manual")).toBe("ABORT bank match conflict");
  ledger.reverse("B1");
  expect(ledger.match(1, "B1", "manual")).toBe("ABORT bank match conflict");
  expect(ledger.match(1, "B1b", "manual")).toBe("ok");
  expect(ledger.lineNet(1)).toBe(1_200_000);
}

/** L6: an adjustment cannot be unmatched, only reversed; after that the line is adjusted again. */
function replayAdjustmentReversed(ledger: BankMatchLedger): void {
  const first = ledger.bankEntry(6, "fee", -3_500);
  expect(first.outcome).toBe("ok");
  expect(ledger.unmatch(6)).toBe("ABORT reverse_required");
  ledger.reverse(first.entry);
  expect(ledger.validMatchCount(6)).toBe(0);
  expect(ledger.lineNet(6)).toBe(0);
  expect(ledger.bankEntry(6, "fee", -3_500).outcome).toBe("ok");
  expect(ledger.lineNet(6)).toBe(-3_500);
}

/** L8: 1,000.00 against B9 999.99; the correction is reversed, so a new one-minor correction. */
function replayCorrectionReversed(ledger: BankMatchLedger): void {
  const first = ledger.bankEntry(8, "correction", 1, "B9");
  expect(first.outcome).toBe("ok");
  ledger.reverse(first.entry);
  expect(ledger.match(8, "B9", "manual")).toBe("amount_mismatch");
  expect(ledger.bankEntry(8, "correction", 1, "B9").outcome).toBe("ok");
  expect(ledger.lineNet(8)).toBe(100_000);
}

/** L9: the correction's original is reversed while the correction entry is still live. */
function replayCorrectionOriginalReversed(ledger: BankMatchLedger): void {
  const correction = ledger.bankEntry(9, "correction", 1, "B11");
  expect(correction.outcome).toBe("ok");
  ledger.reverse("B11");
  expect(ledger.validMatchCount(9)).toBe(0);
  expect(ledger.bankEntry(9, "other", 50_000).outcome).toBe("ABORT reverse_required");
  ledger.post("B11b", 50_000, "TRADE");
  expect(ledger.match(9, "B11b", "manual")).toBe("ABORT reverse_required");
  ledger.reverse(correction.entry);
  expect(ledger.match(9, "B11b", "manual")).toBe("ok");
  expect(ledger.lineNet(9)).toBe(50_000);
}

/** L3: an ordinary match can be unmatched and the line matched again. */
function replayOrdinaryUnmatch(ledger: BankMatchLedger): void {
  expect(ledger.match(3, "B4", "reference")).toBe("ok");
  expect(ledger.unmatch(3)).toBe("ok");
  expect(ledger.match(3, "B3", "manual")).toBe("ok");
  expect(ledger.validMatchCount(3)).toBe(1);
}

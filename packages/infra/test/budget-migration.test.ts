// FAMA-08 (D846, D847, D861, D657): migration 033 adds the budget tables on a new ledger, along the full
// chain from 020 and adjacent from 032 on a ledger with data; no row written before 033 changes and
// the new tables start empty.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { budgetMigrationVersion, latestMigrationVersion } from "../src/storage/migrations.ts";
import { fxBaselineLedger } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, readOnly, rowHashes, tableColumns } from "./support/migration-rows.ts";
import {
  copyLedgerRows,
  ledgerAtVersion,
  ledgerBefore,
} from "./support/trade-invoice-list-fixture.ts";

const before033 = budgetMigrationVersion - 1;
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const count = (filename: string, table: string) =>
  readOnly(filename, (db) => db.prepare(`SELECT count(*) FROM ${table}`).pluck().get());

function write(filename: string, sql: string, ...params: unknown[]) {
  const db = new Database(filename);
  try {
    return db.prepare(sql).run(...params);
  } finally {
    db.close();
  }
}

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fama08-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Migrates a ledger at 032 with data; every row keeps its hash and the budget tables are empty. */
async function upgradesUnchanged(filename: string) {
  expect(schemaVersion(filename)).toBe(before033);
  const columns = tableColumns(filename);
  expect(columns.ma_budget_months).toBeUndefined();
  const rows = rowHashes(filename, columns);
  expect(count(filename, "accounts")).toBeGreaterThan(0);

  await migrated(filename);

  expect(rowHashes(filename, columns)).toEqual(rows);
  expect([count(filename, "ma_budget_months"), count(filename, "ma_budget_lines")]).toEqual([0, 0]);
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual(clean);
}

/** A month row guards its lines; amounts are integers >= 0 on a real account. */
function expectConstrained(filename: string) {
  const [company, account] = readOnly(filename, (db) =>
    db
      .prepare("SELECT company_id,code FROM accounts WHERE category='REVENUE' LIMIT 1")
      .raw()
      .get(),
  ) as [string, string];
  const month = (value: unknown, revision: unknown = 1) =>
    write(filename, "INSERT INTO ma_budget_months VALUES(?,?,?,'t')", company, value, revision);
  const line = (code: unknown, amount: unknown, at = "2026-01") =>
    write(filename, "INSERT INTO ma_budget_lines VALUES(?,?,?,?)", company, at, code, amount);
  expect(month("2026-01").changes).toBe(1);
  expect(line(account, 1_500_000).changes).toBe(1);
  for (const bad of ["2026-1", "2026-01-01", "abcd-ef"]) expect(() => month(bad)).toThrow(/CHECK/);
  for (const bad of [0, 1.5]) expect(() => month("2026-02", bad)).toThrow(/CHECK/);
  expect(write(filename, "UPDATE ma_budget_lines SET amount_minor=0").changes).toBe(1);
  for (const bad of [-1, 1.5, "x"])
    expect(() => write(filename, "UPDATE ma_budget_lines SET amount_minor=?", bad)).toThrow(/CHECK/);
  expect(() => line("NOPE", 1)).toThrow(/FOREIGN KEY/);
  expect(() => line(account, 1, "2026-03")).toThrow(/FOREIGN KEY/);
  expect(() => line(account, 2)).toThrow(/UNIQUE|PRIMARY/);
  write(filename, "DELETE FROM ma_budget_lines");
  write(filename, "DELETE FROM ma_budget_months");
  expect(pragmaChecks(filename)).toEqual(clean);
}

describe("033 budgets", () => {
  it("adds the budget tables on a new ledger with their constraints", async () => {
    const filename = join(directory, "new.sqlite");
    await migrated(filename);
    expect(tableColumns(filename).ma_budget_lines).toEqual([
      "company_id",
      "month",
      "account_code",
      "amount_minor",
    ]);
    copyLedgerRows(baseline, filename);
    expectConstrained(filename);
  });

  it("upgrades along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(baseline, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await ledgerBefore(filename, "ma_budget_months", before033);
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
    expectConstrained(filename);
  });

  it("upgrades adjacent from 032 with data", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, before033);
    copyLedgerRows(baseline, filename);
    await upgradesUnchanged(filename);
    expectConstrained(filename);
  });
});

// FAMA-04 (D843, D854, D657): migration 032 adds the nullable accounts.cash_flow_class override on a
// new ledger, along the full chain from 020 and adjacent from 031 on a ledger with data; every
// existing account keeps its default (NULL) and no row written before 032 changes.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  cashFlowClassMigrationVersion,
  latestMigrationVersion,
} from "../src/storage/migrations.ts";
import { fxBaselineLedger } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, readOnly, rowHashes, tableColumns } from "./support/migration-rows.ts";
import {
  copyLedgerRows,
  ledgerAtVersion,
  ledgerBefore,
} from "./support/trade-invoice-list-fixture.ts";

const before032 = cashFlowClassMigrationVersion - 1;
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const overrides = (filename: string) =>
  readOnly(filename, (db) =>
    db
      .prepare("SELECT DISTINCT cash_flow_class FROM accounts ORDER BY cash_flow_class")
      .pluck()
      .all(),
  );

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
  directory = await mkdtemp(join(tmpdir(), "erp-fama04-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Migrates a ledger at 031 with data; every row keeps its hash and every account its default. */
async function upgradesUnchanged(filename: string) {
  expect(schemaVersion(filename)).toBe(before032);
  const columns = tableColumns(filename);
  expect(columns.accounts).not.toContain("cash_flow_class");
  const rows = rowHashes(filename, columns);
  const accounts = readOnly(filename, (db) =>
    db.prepare("SELECT count(*) FROM accounts").pluck().get(),
  );
  expect(accounts).toBeGreaterThan(0);

  await migrated(filename);

  expect(rowHashes(filename, columns)).toEqual(rows);
  expect(overrides(filename)).toEqual([null]);
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual(clean);
}

/** Only the three classes, never on a cash account, and NULL restores the default. */
function expectConstrained(filename: string) {
  const company = readOnly(filename, (db) =>
    db.prepare("SELECT company_id FROM accounts LIMIT 1").pluck().get(),
  );
  const set = (value: unknown, group: string) =>
    write(
      filename,
      "UPDATE accounts SET cash_flow_class=? WHERE company_id=? AND code=(SELECT min(code) FROM accounts WHERE company_id=? AND report_group=?)",
      value,
      company,
      company,
      group,
    );
  expect(set("financing", "otherLiabilities").changes).toBe(1);
  expect(overrides(filename)).toEqual([null, "financing"]);
  for (const bad of ["cash", "Financing", ""])
    expect(() => set(bad, "otherLiabilities")).toThrow(/CHECK/);
  expect(() => set("operating", "cash")).toThrow(/CHECK/);
  expect(() =>
    write(filename, "UPDATE accounts SET report_group='cash' WHERE cash_flow_class IS NOT NULL"),
  ).toThrow(/CHECK/);
  set(null, "otherLiabilities");
  expect(overrides(filename)).toEqual([null]);
  expect(pragmaChecks(filename)).toEqual(clean);
}

describe("032 account cash flow class", () => {
  it("adds the nullable override on a new ledger with its constraint", async () => {
    const filename = join(directory, "new.sqlite");
    await migrated(filename);
    expect(tableColumns(filename).accounts).toContain("cash_flow_class");
    copyLedgerRows(baseline, filename);
    expectConstrained(filename);
  });

  it("upgrades along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(baseline, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await ledgerBefore(filename, "cash_flow_class", before032);
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
    expectConstrained(filename);
  });

  it("upgrades adjacent from 031 with data, every account on its default", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, before032);
    copyLedgerRows(baseline, filename);
    await upgradesUnchanged(filename);
    expectConstrained(filename);
  });
});

// FAMA-02a (D842, D657): migration 031 adds the immutable ledger_companies.sandbox flag on a new
// ledger, along the full chain from 020 and adjacent from 030 on a ledger with data; every existing
// company becomes a real one (0) and no row written before 031 changes.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  companySandboxMigrationVersion,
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

const before031 = companySandboxMigrationVersion - 1;
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const flags = (filename: string) =>
  readOnly(filename, (db) =>
    db.prepare("SELECT company_id, sandbox FROM ledger_companies ORDER BY company_id").all(),
  );

function write(filename: string, sql: string, ...params: unknown[]) {
  const db = new Database(filename);
  try {
    return db.prepare(sql).run(...params);
  } finally {
    db.close();
  }
}

/** A second company next to the baseline's DEFAULT, so the backfill covers more than one row. */
function addCompany(filename: string, code: string) {
  const db = new Database(filename);
  try {
    db.exec(
      "INSERT OR IGNORE INTO tenants(tenant_id) VALUES('LOCAL'); INSERT OR IGNORE INTO books(tenant_id,book_id) VALUES('LOCAL','LOCAL')",
    );
    db.prepare("INSERT INTO companies(tenant_id,book_id,company_id) VALUES('LOCAL','LOCAL',?)").run(
      code,
    );
    db.prepare(
      "INSERT INTO ledger_companies(company_id,name,currency,scale,year,close_mode,revision) VALUES(?,?,'CNY',2,2026,'annual',1)",
    ).run(code, `${code} Ltd`);
  } finally {
    db.close();
  }
}

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fama02a-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
  addCompany(baseline, "SECOND");
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Migrates a ledger at 030 with data; every row keeps its hash and every company is real. */
async function upgradesUnchanged(filename: string) {
  expect(schemaVersion(filename)).toBe(before031);
  const columns = tableColumns(filename);
  expect(columns.ledger_companies).not.toContain("sandbox");
  const rows = rowHashes(filename, columns);
  const companies = readOnly(filename, (db) =>
    db.prepare("SELECT company_id FROM ledger_companies ORDER BY company_id").pluck().all(),
  );
  expect(companies).toEqual(["DEFAULT", "SECOND"]);

  await migrated(filename);

  expect(rowHashes(filename, columns)).toEqual(rows);
  expect(flags(filename)).toEqual(companies.map((company_id) => ({ company_id, sandbox: 0 })));
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual(clean);
}

function expectImmutable(filename: string) {
  write(filename, "UPDATE ledger_companies SET name='Renamed' WHERE company_id='SECOND'");
  expect(() => write(filename, "UPDATE ledger_companies SET sandbox=1")).toThrow(/immutable/);
  addCompany(filename, "DEMO");
  expect(() =>
    write(filename, "UPDATE ledger_companies SET sandbox=1 WHERE company_id='DEMO'"),
  ).toThrow(/immutable/);
  write(filename, "DELETE FROM ledger_companies WHERE company_id='DEMO'");
  write(filename, "DELETE FROM companies WHERE company_id='DEMO'");
  expect(flags(filename)).toContainEqual({ company_id: "SECOND", sandbox: 0 });
}

describe("031 company sandbox", () => {
  it("adds the flag on a new ledger: default 0, only 0 or 1, never changed", async () => {
    const filename = join(directory, "new.sqlite");
    await migrated(filename);
    expect(tableColumns(filename).ledger_companies).toContain("sandbox");
    addCompany(filename, "REAL");
    expect(flags(filename)).toEqual([{ company_id: "REAL", sandbox: 0 }]);
    const insert = (code: string, sandbox: unknown) => {
      write(
        filename,
        "INSERT INTO companies(tenant_id,book_id,company_id) VALUES('LOCAL','LOCAL',?)",
        code,
      );
      write(
        filename,
        "INSERT INTO ledger_companies(company_id,name,currency,scale,year,close_mode,revision,sandbox) VALUES(?,?,'CNY',2,2026,'annual',1,?)",
        code,
        code,
        sandbox,
      );
    };
    insert("SANDBOX", 1);
    expect(() => insert("BAD", 2)).toThrow(/CHECK/);
    expect(() =>
      write(filename, "UPDATE ledger_companies SET sandbox=0 WHERE company_id='SANDBOX'"),
    ).toThrow(/immutable/);
    expect(() =>
      write(filename, "UPDATE ledger_companies SET sandbox=1 WHERE company_id='REAL'"),
    ).toThrow(/immutable/);
    write(filename, "UPDATE ledger_companies SET sandbox=1 WHERE company_id='SANDBOX'");
    expect(flags(filename)).toContainEqual({ company_id: "SANDBOX", sandbox: 1 });
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("upgrades along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(baseline, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await ledgerBefore(filename, "ledger_companies_sandbox_fixed", before031);
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
    expectImmutable(filename);
  });

  it("upgrades adjacent from 030 with data, every company real and the flag fixed", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, before031);
    copyLedgerRows(baseline, filename);
    await upgradesUnchanged(filename);
    expectImmutable(filename);
  });
});

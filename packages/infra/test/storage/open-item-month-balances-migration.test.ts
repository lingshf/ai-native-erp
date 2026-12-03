// PERF-AGE (D871 AC5, D657): migration 035 on ledgers with data, along both paths with their own
// fixtures. The full chain from 012 proves rows come through every step and the backfill matches
// its recompute, a back-dated receipt included; the adjacent step from 034 compares the source rows
// and the old projection's reads with `fixtures/perf-age-base.json`, written on base 5a4d349 by
// scripts/perf-age-baseline.ts from support/trade-ageing-mixed.ts.
import { copyFileSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  ageingCacheMigrationVersion,
  latestMigrationVersion,
} from "../../src/storage/migrations.ts";
import { projection } from "../../src/storage/trade-reporting-projection.ts";
import { fingerprintOf, upgradeTo } from "../support/ai-origins-upgrade.ts";
import { pragmaChecks, schemaVersion } from "../support/inventory-fixture.ts";
import { type Columns, migrated, readOnly, rowHashes } from "../support/migration-rows.ts";
import {
  cachedMonthBalances,
  recomputedMonthBalances,
} from "../support/open-item-month-balances.ts";
import { backDate, chainLedger } from "../support/trade-ageing-chain.ts";
import { mixedLedger, projectionReads, sourceTables } from "../support/trade-ageing-mixed.ts";
import { copyLedgerRows, ledgerAtVersion } from "../support/trade-invoice-list-fixture.ts";

const base = JSON.parse(
  readFileSync(new URL("../fixtures/perf-age-base.json", import.meta.url), "utf8"),
) as { base: string; columns: Columns; hashes: Record<string, string[]>; reads: object };
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const tradeAdjustmentsVersion = 12;

let directory: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-perf-age-migration-"));
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Each source table's row count and sorted primary keys. */
const sourceKeys = (filename: string) =>
  readOnly(filename, (db) =>
    Object.fromEntries(
      sourceTables.map((table) => {
        const key = db
          .prepare("SELECT name FROM pragma_table_info(?) WHERE pk>0 ORDER BY pk")
          .pluck()
          .all(table) as string[];
        const rows = db
          .prepare(`SELECT ${key.map((name) => `"${name}"`).join(",")} FROM "${table}"`)
          .raw()
          .all()
          .map((row) => JSON.stringify(row))
          .sort();
        return [table, { count: rows.length, keys: rows }];
      }),
    ),
  );
const cacheMatchesRecompute = (filename: string) =>
  readOnly(filename, (db) => {
    const cached = cachedMonthBalances(db);
    expect(cached.length).toBeGreaterThan(0);
    expect(cached).toEqual(recomputedMonthBalances(db));
  });

const setRuns = (filename: string, status: string) => {
  const db = new Database(filename);
  try {
    const runs = db.prepare("SELECT 1 FROM sqlite_schema WHERE name='legacy_import_runs'").get();
    if (runs) db.prepare("UPDATE legacy_import_runs SET status=?").run(status);
  } finally {
    db.close();
  }
};

/**
 * The source ledger at the latest version copied into a new ledger at `version`. Imported journals
 * insert only under an importing run, so a scratch copy's runs reopen for the copy.
 */
async function older(source: string, name: string, version: number) {
  const filename = join(directory, name);
  const scratch = `${filename}.source`;
  copyFileSync(source, scratch);
  setRuns(scratch, "importing");
  await ledgerAtVersion(filename, version);
  copyLedgerRows(scratch, filename);
  setRuns(filename, "reconciled");
  return filename;
}

async function freshFingerprint() {
  const filename = join(directory, `fresh-${Math.random()}.sqlite`);
  await migrated(filename);
  return fingerprintOf(filename);
}

describe("035 open item month balances", () => {
  it("upgrades along the full chain from 012 one version at a time", async () => {
    const source = join(directory, "chain-source.sqlite");
    await chainLedger(source);
    const filename = await older(source, "chain.sqlite", tradeAdjustmentsVersion);
    backDate(filename);
    const keys = sourceKeys(filename);
    expect(keys.settlements.count).toBe(3);
    for (const { count } of Object.values(keys)) expect(count).toBeGreaterThan(0);

    for (
      let version = tradeAdjustmentsVersion + 1;
      version < ageingCacheMigrationVersion;
      version++
    ) {
      await upgradeTo(filename, version);
      expect(schemaVersion(filename)).toBe(version);
      expect(sourceKeys(filename)).toEqual(keys);
    }
    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(sourceKeys(filename)).toEqual(keys);
    cacheMatchesRecompute(filename);
    expect(pragmaChecks(filename)).toEqual(clean);
    expect(await fingerprintOf(filename)).toBe(await freshFingerprint());
  }, 120_000);

  it("upgrades adjacent from 034 keeping the base's source rows and projection reads", async () => {
    const source = join(directory, "mixed-source.sqlite");
    await mixedLedger(source);
    const filename = await older(source, "adjacent.sqlite", ageingCacheMigrationVersion - 1);
    expect(rowHashes(filename, base.columns)).toEqual(base.hashes);
    expect(projectionReads(filename)).toEqual(base.reads);

    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(rowHashes(filename, base.columns)).toEqual(base.hashes);
    cacheMatchesRecompute(filename);
    expect(projectionReads(filename, projection)).toEqual(base.reads);
    expect(pragmaChecks(filename)).toEqual(clean);
    expect(await fingerprintOf(filename)).toBe(await freshFingerprint());
  }, 120_000);
});

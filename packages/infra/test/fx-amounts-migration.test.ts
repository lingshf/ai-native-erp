// FX-04 acceptance 1 and 2 (FX-AC-17): migration 026 adds the seven empty fx side tables and
// upgrades the §13.6 posted ledger along both paths of D657 without changing reconciliation,
// ageing or any existing row.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fxAmountsMigrationVersion, latestMigrationVersion } from "../src/storage/migrations.ts";
import { fxBaselineOracle, normalisedOutputs } from "./support/fx-baseline-oracle.ts";
import { fxBaselineLedger, reportingOutputs } from "./support/fx-fixture.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { migrated, readOnly, rowHashes, tableColumns } from "./support/migration-rows.ts";
import {
  copyLedgerRows,
  ledgerAtVersion,
  ledgerBefore,
} from "./support/trade-invoice-list-fixture.ts";

const sideTables = [
  "fx_document_amounts",
  "fx_document_line_amounts",
  "fx_item_amounts",
  "fx_settlement_amounts",
  "fx_action_item_amounts",
  "fx_unrealized_entries",
  "journal_line_currency",
];
const businessTables = [
  "journal_entries",
  "journal_lines",
  "open_items",
  "settlements",
  "trade_actions",
  "receipts",
];
const emptySideTables = Object.fromEntries(sideTables.map((table) => [table, []]));

let directory: string, source: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fx04-migration-"));
  source = join(directory, "baseline.sqlite");
  await fxBaselineLedger(source);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

const accountIndex = (filename: string) =>
  readOnly(filename, (db) =>
    db
      .prepare("SELECT tbl_name FROM sqlite_schema WHERE type='index' AND name=?")
      .pluck()
      .get("journal_line_currency_account"),
  );

/** Migrates a ledger one version before 026 and checks everything both D657 paths share. */
async function upgradesUnchanged(filename: string): Promise<void> {
  expect(schemaVersion(filename)).toBe(fxAmountsMigrationVersion - 1);
  const before = await reportingOutputs(filename);
  const columns = tableColumns(filename);
  const rows = rowHashes(filename, columns);
  // O₁ must also equal what the pre-FX-04 report code returns, not only O₂.
  expect(normalisedOutputs(before)).toEqual(fxBaselineOracle);
  for (const table of businessTables) expect(rows[table]?.length).toBeGreaterThan(0);

  await migrated(filename);

  expect(await reportingOutputs(filename)).toEqual(before);
  expect(rowHashes(filename, columns)).toEqual(rows);
  expect(rowHashes(filename, tableColumns(filename))).toMatchObject(emptySideTables);
  expect(accountIndex(filename)).toBe("journal_line_currency");
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
}

describe("026 fx amount side tables", () => {
  it("exist empty with their account index on a new ledger", async () => {
    const filename = join(directory, "new.sqlite");
    await migrated(filename);
    const columns = tableColumns(filename);
    expect(Object.keys(columns)).toEqual(expect.arrayContaining(sideTables));
    expect(rowHashes(filename, columns)).toMatchObject(emptySideTables);
    expect(accountIndex(filename)).toBe("journal_line_currency");
    expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
  });

  it("upgrade along the adjacent path from the latest base version", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, fxAmountsMigrationVersion - 1);
    copyLedgerRows(source, filename);
    await upgradesUnchanged(filename);
  });

  it("upgrade along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(source, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await ledgerBefore(filename, "CREATE TABLE fx_document_amounts", fxAmountsMigrationVersion - 1);
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
  });
});

// FX-12 acceptance 6: migration 030 re-clusters the U journal, backfills the U balances and drops
// the lines' object index on a new ledger, along the full chain from 020 and adjacent from 029 on a
// ledger with runs, a cancel and settlement U, changing no row, reconciliation or ageing.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  fxUnrealizedStorageMigrationVersion,
  latestMigrationVersion,
} from "../src/storage/migrations.ts";
import { fxBaselineLedger, reportingOutputs } from "./support/fx-fixture.ts";
import { fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company } from "./support/fx-trade-fixture.ts";
import { historyReads } from "./support/fx-unrealized-history.ts";
import { unrealizedConsistency, unrealizedReads } from "./support/fx-unrealized-oracle.ts";
import { pragmaChecks, schemaVersion } from "./support/inventory-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { migrated, readOnly, rowHashes, tableColumns } from "./support/migration-rows.ts";
import { withReadonly } from "./support/trade-ledger.ts";
import {
  copyLedgerRows,
  ledgerAtVersion,
  ledgerBefore,
} from "./support/trade-invoice-list-fixture.ts";

const before030 = fxUnrealizedStorageMigrationVersion - 1;
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const indexes = (filename: string) =>
  readOnly(filename, (db) =>
    db
      .prepare("SELECT name FROM sqlite_schema WHERE type='index' AND name LIKE 'fx_%'")
      .pluck()
      .all(),
  );
/** Backfilled sources with no journal row; the journal's foreign key covers the reverse. */
const sourcesOutsideJournal = (filename: string) =>
  readOnly(filename, (db) =>
    db
      .prepare(
        `SELECT * FROM fx_unrealized_sources s WHERE NOT EXISTS (SELECT 1 FROM fx_unrealized_entries e
          WHERE e.company_id=s.company_id AND e.effective_date=s.effective_date
            AND e.source_kind=s.source_kind AND e.source_id=s.source_id)`,
      )
      .all(),
  );

let directory: string, baseline: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fx12-migration-"));
  baseline = join(directory, "baseline.sqlite");
  await fxBaselineLedger(baseline);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Migrates a ledger at 029 and checks rows, reports, balances and the schema. */
async function upgradesUnchanged(filename: string) {
  expect(schemaVersion(filename)).toBe(before030);
  const reports = await reportingOutputs(filename);
  const columns = tableColumns(filename);
  const rows = rowHashes(filename, columns);

  await migrated(filename);

  expect(rowHashes(filename, columns)).toEqual(rows);
  expect(await reportingOutputs(filename)).toEqual(reports);
  const state = readOnly(filename, unrealizedConsistency);
  expect(state.balances).toEqual(state.journal);
  expect(state.zeroBalances).toBe(0);
  expect(indexes(filename)).not.toContain("fx_revaluation_lines_object");
  expect(sourcesOutsideJournal(filename)).toEqual([]);
  expect(schemaVersion(filename)).toBe(latestMigrationVersion);
  expect(pragmaChecks(filename)).toEqual(clean);
  return state;
}

describe("030 fx unrealized storage", () => {
  const env = useInventoryLedger("erp-fx12-migration-ledger", seedFxSettlementTemplate);
  const steps = fxRevaluationSteps(env);

  it("exists empty on a new ledger", async () => {
    const filename = join(directory, "new.sqlite");
    await migrated(filename);
    expect(tableColumns(filename).fx_unrealized_balances).toEqual([
      "company_id",
      "item_id",
      "pl_account",
      "dimension_key",
      "amount_acc_minor",
    ]);
    expect(readOnly(filename, unrealizedConsistency).balances).toEqual([]);
    expect(pragmaChecks(filename)).toEqual(clean);
  });

  it("upgrades along the full chain from 020, keeping every row written at 020", async () => {
    const filename = join(directory, "full-chain.sqlite");
    await ledgerAtVersion(filename, 20);
    copyLedgerRows(baseline, filename);
    const at020 = tableColumns(filename);
    const rows020 = rowHashes(filename, at020);
    await ledgerBefore(filename, "CREATE TABLE fx_unrealized_entries_new", before030);
    await upgradesUnchanged(filename);
    expect(rowHashes(filename, at020)).toEqual(rows020);
  });

  it("upgrades adjacent from 029 with runs, a cancel and settlement U, backfilling balances", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await steps.receivable("2026-07-02", "0.9");
    const settled = await steps.receivable("2026-07-03", "0.9");
    await steps.closing("2026-07-31", "0.92");
    await steps.closing("2026-08-31", "0.93");
    await steps.revalue("items", "2026-07-31");
    await steps.rate("2026-08-05", "0.93");
    await steps.settle("AR", "C1", "USD", "2026-08-05", [[settled, 10000]]);
    const r2 = (await steps.revalue("items", "2026-08-31")).receipt.runId as string;
    await steps.cancelRun(r2, "2026-09-01");
    const filename = join(directory, "adjacent.sqlite");
    await ledgerAtVersion(filename, before030);
    copyLedgerRows(env.ledger.filename, filename);
    const kinds = readOnly(filename, (db) =>
      db.prepare("SELECT DISTINCT source_kind FROM fx_unrealized_entries ORDER BY 1").pluck().all(),
    );
    expect(kinds).toEqual(["revaluation", "settlement"]);
    const state = await upgradesUnchanged(filename);
    expect(state.balances).toContainEqual(expect.objectContaining({ item_id: id, amount: 2000n }));
    for (const cutoff of ["2026-07-31", "2026-08-05", "2026-08-31", "2026-09-01"]) {
      const reads = await withReadonly(filename, (db) => unrealizedReads(db, company, cutoff));
      expect(reads.actual).toEqual(reads.expected);
    }
    const history = await withReadonly(filename, (db) => historyReads(db, company));
    expect(history.actual).toEqual(history.expected);
  });
});

// INV-01a (INV-AC-1, design/inventory-design.md §7, D657): the inventory migration upgrades a
// ledger with posted trade documents and a reconciled legacy-imported ledger along both paths —
// the full chain from 020 and the adjacent step from the migration right before it — without
// changing products, their configuration history or any table referencing a product.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSqliteStorage } from "../src/storage/index.ts";
import {
  inventoryMigrationVersion,
  latestMigrationVersion,
  migrateConnection,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import {
  columnsOf,
  copyLegacyLedgerRows,
  postedTradeLedger,
  pragmaChecks,
  productTableRows,
  reconciledLegacyLedger,
  schemaObjects,
  schemaVersion,
} from "./support/inventory-fixture.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const tinv09Version = 20;
const predecessorVersion = inventoryMigrationVersion - 1;
const paths = [
  { path: "full chain", from: tinv09Version },
  { path: "adjacent", from: predecessorVersion },
];
// Including INV-09's (migration 023) credit / source indexes and return trigger.
const inventoryObjects = [
  "index:inventory_layers_open",
  "index:inventory_movements_count",
  "index:inventory_movements_credit",
  "index:inventory_movements_document",
  "index:inventory_movements_product_date",
  "index:inventory_movements_source",
  "table:inventory_consumptions",
  "table:inventory_count_events",
  "table:inventory_count_lines",
  "table:inventory_counts",
  "table:inventory_layers",
  "table:inventory_movements",
  "trigger:inventory_consumptions_issue",
  "trigger:inventory_consumptions_no_delete",
  "trigger:inventory_consumptions_no_update",
  "trigger:inventory_count_events_cancel",
  "trigger:inventory_count_events_decision",
  "trigger:inventory_count_events_no_delete",
  "trigger:inventory_count_events_no_update",
  "trigger:inventory_count_lines_no_delete",
  "trigger:inventory_count_lines_no_update",
  "trigger:inventory_count_lines_open",
  "trigger:inventory_counts_no_delete",
  "trigger:inventory_counts_no_update",
  "trigger:inventory_layers_no_delete",
  "trigger:inventory_layers_receipt",
  "trigger:inventory_layers_remaining_only",
  "trigger:inventory_movements_count_event",
  "trigger:inventory_movements_count_product",
  "trigger:inventory_movements_no_delete",
  "trigger:inventory_movements_no_update",
  "trigger:inventory_movements_return_source",
  "trigger:inventory_movements_reversal_source",
  "trigger:inventory_movements_stock_product",
];
const isInventory = (name: string) => name.includes("inventory_");

let directory: string;
const cleanups: (() => void)[] = [];
type Source = "posted" | "legacy";
const sources: Record<Source, string> = { posted: "", legacy: "" };
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv01a-migration-"));
  sources.posted = join(directory, "posted.sqlite");
  sources.legacy = join(directory, "legacy.sqlite");
  await postedTradeLedger(sources.posted);
  await reconciledLegacyLedger(
    { onTestFinished: (cleanup) => cleanups.push(cleanup) },
    sources.legacy,
  );
  // Two full ledgers (posting and a legacy import with reconciliation) exceed the default hook
  // timeout under a loaded full suite.
}, 120_000);
afterAll(async () => {
  for (const cleanup of cleanups) cleanup();
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A new ledger at `version` holding every row of the `source` ledger. */
async function olderCopy(source: Source, version: number, name: string): Promise<string> {
  const filename = join(directory, `${name}.sqlite`);
  await ledgerAtVersion(filename, version);
  if (source === "legacy")
    copyLegacyLedgerRows(sources.legacy, filename, join(directory, `${name}-scratch.sqlite`));
  else copyLedgerRows(sources.posted, filename);
  return filename;
}
async function migrate(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
}
const withoutInventory = (rows: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(rows).filter(([table]) => !isInventory(table)));
/** `after` without inventory tables, and without product-referencing tables a later migration
 * added (e.g. 022's trade_quote_lines) while they are still empty. */
const comparable = (after: Record<string, string[]>, before: Record<string, string[]>) =>
  Object.fromEntries(
    Object.entries(withoutInventory(after)).filter(
      ([table, rows]) => table in before || rows.length > 0,
    ),
  );

describe.for(paths)("$path upgrade from version $from", ({ path, from }) => {
  it.for(["posted", "legacy"] as const)("keeps every %s product row", async (source) => {
    const filename = await olderCopy(source, from, `${source}-${path}`);
    const productColumns = columnsOf(filename, "trade_products");
    const before = productTableRows(filename, productColumns);
    const objectsBefore = schemaObjects(filename);
    if (source === "posted")
      for (const table of ["trade_products", "trade_order_lines", "trade_document_lines"])
        expect(before[table].length, table).toBeGreaterThan(0);

    await migrate(filename);

    const checks = pragmaChecks(filename);
    console.info(`INV-AC-1 ${source} ${from}→${schemaVersion(filename)}`, JSON.stringify(checks));
    expect(checks).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
    const after = productTableRows(filename, productColumns);
    expect(comparable(after, before)).toEqual(before);
    expect(Object.values(after).flat().length).toBe(Object.values(before).flat().length);
    expect(columnsOf(filename, "trade_products")).toEqual([
      ...productColumns,
      "inventory_account",
      "cogs_account",
      "shrinkage_account",
      "overage_account",
    ]);
    expect(
      productTableRows(filename, ["inventory_account", "cogs_account"]).trade_products,
    ).toEqual(before.trade_products.map(() => '{"inventory_account":null,"cogs_account":null}'));
    expect(objectsBefore.filter(isInventory)).toEqual([]);
    expect(schemaObjects(filename).filter(isInventory)).toEqual(inventoryObjects);
  });
});

it("rejects an orphaned product reference and stays at the predecessor version", async () => {
  const filename = await olderCopy("posted", predecessorVersion, "orphan");
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = OFF");
    db.prepare("DELETE FROM trade_products WHERE code='CONSULT'").run();
  } finally {
    db.close();
  }
  const objectsBefore = schemaObjects(filename);

  await expect(migrate(filename)).rejects.toMatchObject({ code: "SCHEMA_MISMATCH" });

  expect(schemaVersion(filename)).toBe(predecessorVersion);
  expect(schemaObjects(filename)).toEqual(objectsBefore);
});

// All pending migrations share one transaction, and SQLite only resets defer_foreign_keys at
// COMMIT: without the explicit reset, every later migration would run with deferred checks.
it("restores immediate foreign key checks before the next step of the migration transaction", async () => {
  const filename = await olderCopy("posted", predecessorVersion, "reset");
  const backend = sqliteBackend({ filename });
  const db = await backend.acquire(false, true);
  const deferredAtRecord: unknown[] = [];
  try {
    await db.begin();
    await migrateConnection({
      ...db,
      async query(sql, parameters) {
        if (sql.startsWith("INSERT INTO schema_migrations")) {
          const [row] = await db.query("PRAGMA defer_foreign_keys");
          deferredAtRecord.push(Number(row.defer_foreign_keys));
        }
        return db.query(sql, parameters);
      },
    });
    await db.rollback();
  } finally {
    await db.release();
    await backend.close();
  }
  // One record per pending migration (021 and every later one), each with immediate checks.
  expect(deferredAtRecord).toEqual(
    Array.from({ length: latestMigrationVersion - predecessorVersion }, () => 0),
  );
});

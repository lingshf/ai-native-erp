// INV-01a (INV-AC-1): the two source ledgers the inventory migration is proven on, and the
// row / schema / PRAGMA snapshots its tests compare. Both sources are built at the latest version;
// the tests copy their rows into older ledgers (copyLedgerRows) and upgrade those.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { LegacyImportSnapshot, type ImportChoices } from "../../src/legacy/import-plan.ts";
import {
  checkLegacyReconciliation,
  confirmLegacyReconciliation,
} from "../../src/legacy/reconcile.ts";
import { journalTools } from "../../src/storage/journals.ts";
import {
  fxUnrealizedStorageDropped,
  fxUnrealizedStorageNames,
} from "../../src/storage/fx-unrealized-storage-migration.ts";
import { executeLegacyImport } from "../../src/storage/legacy-import.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import {
  accrualNames,
  ageingCacheNames,
  aiOriginNames,
  bankStatementNames,
  budgetNames,
  companySandboxNames,
  costingPostingNames,
  deferralScheduleNames,
} from "../../src/storage/migrations.ts";
import { legacyFixture } from "./legacy-fixture.mjs";
import { copyLedgerRows } from "./trade-invoice-list-fixture.ts";
import {
  invoice,
  invoiceOn,
  line,
  order,
  orderLine,
  seedTradeTemplate,
  tradeSteps,
} from "./trade-ledger.ts";

/** Registers cleanup for fixtures built outside a single test (legacyFixture's `t`). */
export interface CleanupScope {
  onTestFinished(cleanup: () => void): void;
}
export type TableRows = Record<string, string[]>;

/**
 * A ledger with really posted trade documents: an AP invoice on an order line, a direct AP
 * invoice and a cancelled AR service invoice, so products are referenced by order lines,
 * invoice lines and configuration history.
 */
export async function postedTradeLedger(filename: string): Promise<void> {
  await seedTradeTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const ledger = {
      filename,
      journals,
      service: new TradeDocumentService(store, journals, journalTools),
    };
    const { post, cancel } = tradeSteps(ledger);
    await ledger.service.createOrder(
      order({ orderId: "PO-INV", orderDate: "2026-04-01", lines: [orderLine("L1", "10", "3.00")] }),
    );
    await post(invoiceOn("PO-INV", "L1", "6"));
    await post(invoice());
    const sale = invoice({ side: "AR", party: "C1", lines: [line({ product: "CONSULT" })] });
    await post(sale);
    await cancel(sale.documentId);
  } finally {
    await store.close();
  }
  // Callers copy the file as a template, so nothing may be left in the write-ahead log.
  const db = new Database(filename);
  try {
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

const archiveChoices: ImportChoices = {
  drafts: "import-as-draft",
  receipts: "archive-only",
  "source-events": "archive-only",
  "transfer-queue": "archive-only",
  seals: "archive-only",
  audit: "archive-only",
};
/**
 * A ledger created by the legacy import (legacy_import tables and their triggers filled) and
 * confirmed as reconciled, which storage requires before it opens or migrates the ledger.
 */
export async function reconciledLegacyLedger(scope: CleanupScope, target: string): Promise<void> {
  const fixture = legacyFixture(scope, { tradeControls: false });
  const snapshot = new LegacyImportSnapshot(fixture.target, fixture.manifest);
  fixture.readers.push(snapshot);
  await executeLegacyImport(snapshot, { target, choices: archiveChoices });
  const report = await checkLegacyReconciliation(snapshot, target);
  const confirmation = join(fixture.directory, "confirmation.json");
  writeFileSync(
    confirmation,
    JSON.stringify({ knownDifferencesSha256: report.knownDifferencesSha256 }),
  );
  const confirmed = await confirmLegacyReconciliation(snapshot, target, confirmation);
  assert.equal(confirmed.verdict, "pass");
}

/**
 * copyLedgerRows for a legacy-imported source. 014's journal_entries_import trigger accepts an
 * imported journal only while its run is 'importing', so the rows are copied from a scratch copy
 * whose run is in that state, and the run's real status is restored in `target` afterwards.
 */
export function copyLegacyLedgerRows(source: string, target: string, scratch: string): void {
  const status = readonly(source, (db) => {
    db.exec(`VACUUM INTO '${scratch.replaceAll("'", "''")}'`);
    return db.prepare("SELECT status FROM legacy_import_runs").pluck().get();
  });
  setRunStatus(scratch, "importing");
  copyLedgerRows(scratch, target);
  setRunStatus(target, status);
}
function setRunStatus(filename: string, status: unknown): void {
  const db = new Database(filename);
  try {
    assert.equal(db.prepare("UPDATE legacy_import_runs SET status=?").run(status).changes, 1);
  } finally {
    db.close();
  }
}

function readonly<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true });
  try {
    db.defaultSafeIntegers(true);
    return read(db);
  } finally {
    db.close();
  }
}
const json = (row: unknown) =>
  JSON.stringify(row, (_, value) => (typeof value === "bigint" ? `${value}n` : value));

export const columnsOf = (filename: string, table: string): string[] =>
  readonly(
    filename,
    (db) => db.prepare("SELECT name FROM pragma_table_info(?)").pluck().all(table) as string[],
  );

/**
 * Sorted rows of trade_products (only `productColumns`), trade_config_history and every table
 * with a foreign key to trade_products, found through pragma_foreign_key_list.
 */
export function productTableRows(filename: string, productColumns: readonly string[]): TableRows {
  return readonly(filename, (db) => {
    const referencing = db
      .prepare(
        "SELECT DISTINCT m.name FROM sqlite_schema m, pragma_foreign_key_list(m.name) f WHERE m.type='table' AND f.\"table\"='trade_products' ORDER BY m.name",
      )
      .pluck()
      .all() as string[];
    const rows = (table: string, columns = "*") =>
      db.prepare(`SELECT ${columns} FROM "${table}"`).all().map(json).sort();
    return {
      trade_products: rows("trade_products", productColumns.map((name) => `"${name}"`).join(",")),
      trade_config_history: rows("trade_config_history"),
      ...Object.fromEntries(referencing.map((table) => [table, rows(table)])),
    };
  });
}

/** `type:name` of every table, index, trigger and view, sorted. */
export const schemaObjects = (filename: string): string[] =>
  readonly(
    filename,
    (db) =>
      db
        .prepare(
          "SELECT type||':'||name FROM sqlite_schema WHERE name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY 1",
        )
        .pluck()
        .all() as string[],
  );

/** FX-12: `names` as migration 030 leaves them — its objects added, the dropped index gone. */
export const withFxUnrealizedStorage = (names: readonly string[]): string[] =>
  [
    ...names.filter((name) => !fxUnrealizedStorageDropped.includes(name)),
    ...fxUnrealizedStorageNames,
  ].sort();

/** `names` as the latest ledger has them: migration 030's changes, 031's sandbox trigger, 033's and 034's tables, 035's cache, 036's and 037's tables, 039's accruals. */
export const withLatestStorage = (names: readonly string[]): string[] =>
  [
    ...withFxUnrealizedStorage(names),
    ...companySandboxNames,
    ...budgetNames,
    ...aiOriginNames,
    ...ageingCacheNames,
    ...costingPostingNames,
    ...bankStatementNames,
    ...deferralScheduleNames,
    ...accrualNames,
  ].sort();

export const schemaVersion = (filename: string): number =>
  readonly(filename, (db) =>
    Number(db.prepare("SELECT max(version) FROM schema_migrations").pluck().get()),
  );

/** The raw PRAGMA foreign_key_check and integrity_check results. */
export const pragmaChecks = (filename: string) =>
  readonly(filename, (db) => ({
    foreignKeyCheck: db.pragma("foreign_key_check"),
    integrityCheck: db.pragma("integrity_check", { simple: true }),
  }));

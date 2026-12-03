// AI-10 (D657) upgrade steps for the migration-034 tests: older ledgers holding the rows of a ledger
// built at the latest version, single-version upgrades and the label state after them.
import { copyFileSync, readdirSync } from "node:fs";
import Database from "better-sqlite3";
import { migrationFile } from "../../src/storage/migration-files.ts";
import { schemaFingerprint } from "../../src/storage/schema.ts";
import { readOnly } from "./migration-rows.ts";
import { copyLedgerRows, ledgerAtVersion, ledgerBefore } from "./trade-invoice-list-fixture.ts";

const migrationNames = readdirSync(new URL("../../migrations/sqlite/", import.meta.url))
  .filter((name) => name.endsWith(".sql"))
  .sort();

/**
 * A new ledger at `version` (before 034) holding every row of `source`, a ledger at the latest
 * version. 034's `journal_drafts.ai_filled` is dropped from a scratch copy first: copyLedgerRows
 * copies only the older target's columns and requires every newer one to be NULL.
 */
export async function olderLedger(source: string, target: string, version: number) {
  const scratch = `${target}.source`;
  copyFileSync(source, scratch);
  const db = new Database(scratch);
  try {
    db.exec("ALTER TABLE journal_drafts DROP COLUMN ai_filled");
  } finally {
    db.close();
  }
  await ledgerAtVersion(target, version);
  copyLedgerRows(scratch, target);
}

/** Runs exactly the next migration on `filename`, which is at `version - 1`, before the latest. */
export async function upgradeTo(filename: string, version: number): Promise<void> {
  const next = await migrationFile(migrationNames[version]);
  await ledgerBefore(filename, next.sql, version);
}

/** Labelled drafts and origin rows: both 0 on any ledger upgraded to 034. */
export const labelCounts = (filename: string) =>
  readOnly(filename, (db) => ({
    labelledDrafts: db
      .prepare("SELECT count(*) FROM journal_drafts WHERE ai_filled<>0")
      .pluck()
      .get(),
    drafts: db.prepare("SELECT count(*) FROM journal_drafts").pluck().get(),
    origins: db.prepare("SELECT count(*) FROM ai_document_origins").pluck().get(),
  }));

/** The schema fingerprint the storage computes for its own migrations. */
export function fingerprintOf(filename: string): Promise<string> {
  const db = new Database(filename, { readonly: true });
  const connection = { query: async (sql: string) => db.prepare(sql).all() as never };
  return schemaFingerprint(connection).finally(() => db.close());
}

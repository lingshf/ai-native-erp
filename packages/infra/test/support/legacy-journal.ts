// INV-05: one historical journal through the legacy import path (D649), for reconciliation
// tests that need non-TRADE GL on a control account. Like the importer, it writes through
// `masterDataRepository` on its own connection; the run is `importing` only inside that
// transaction, because the store refuses connections while a run is unreconciled.
import Database from "better-sqlite3";
import type { MasterDataStore } from "@erp/core/application";
import { JournalService } from "@erp/core/application";
import type { JournalDraft } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { masterDataRepository } from "../../src/storage/master-data.ts";
import type { Connection, Row } from "../../src/storage/types.ts";
import { fixedId } from "./inventory-ledger.ts";

const insertRun =
  "INSERT INTO legacy_import_runs(id,tool,snapshot_sha,choices,migration_version,status,created_at) VALUES(?,'legacy.import.v2','\"fixture\"','{}',0,'importing','2026-01-10T00:00:00Z')";
const insertRef =
  "INSERT INTO legacy_refs(source,object_type,legacy_id,target_id,run_id,evidence) VALUES('enterprise','journals','J1',?,?,'{}')";

const connection = (db: Database.Database): Connection => ({
  async query(sql, values = []) {
    const statement = db.prepare(sql);
    if (statement.reader) return statement.all(...values) as Row[];
    statement.run(...values);
    return [];
  },
  async script(sql) {
    db.exec(sql);
  },
  async begin() {},
  async commit() {},
  async rollback() {},
  async release() {},
});

type Line = JournalDraft["lines"][number];
const legacyDraft = (id: string, date: string, lines: readonly Line[]): JournalDraft => ({
  id,
  revision: 1,
  sourceRef: `LEGACY:${id}`,
  date,
  documentDate: date,
  taxDate: date,
  memo: "Fictional legacy balance",
  kind: "normal",
  operation: "journal",
  originalId: null,
  headerDimensions: {},
  lines: [...lines],
});
const line = (account: string, debit: string, credit: string): Line => ({
  account,
  debit,
  credit,
  dimensions: {},
  suspense: null,
});

/** Debits `account` and credits capital 3000 by `amount` in one reconciled legacy run. */
export async function importLegacyJournal(filename: string, account: string, amount: string) {
  return importLegacyLines(filename, "2026-01-10", [
    line(account, amount, "0"),
    line("3000", "0", amount),
  ]);
}

/**
 * Imports one historical journal of `lines` (up to 2,000) on `date` in one reconciled run; a
 * ledger with fixed-id journals of its own passes fresh `ids`.
 */
export async function importLegacyLines(
  filename: string,
  date: string,
  lines: readonly { account: string; debit: string; credit: string }[],
  { run, entry } = { run: fixedId(700), entry: fixedId(701) },
) {
  const db = new Database(filename, { fileMustExist: true });
  db.defaultSafeIntegers(true);
  db.pragma("foreign_keys=ON");
  const repo = masterDataRepository(connection(db));
  const store: MasterDataStore = { read: (work) => work(repo), write: (work) => work(repo) };
  const journals = new JournalService(store, journalTools);
  const draft = legacyDraft(
    entry,
    date,
    lines.map(({ account, debit, credit }) => line(account, debit, credit)),
  );
  try {
    db.exec("BEGIN IMMEDIATE");
    db.prepare(insertRun).run(run);
    db.prepare(insertRef).run(entry, run);
    await journals.importHistorical(repo, "DEFAULT", draft, { run, closing: false });
    db.prepare("UPDATE legacy_import_runs SET status='reconciled' WHERE id=?").run(run);
    db.exec("COMMIT");
    return entry;
  } finally {
    if (db.inTransaction) db.exec("ROLLBACK");
    db.close();
  }
}

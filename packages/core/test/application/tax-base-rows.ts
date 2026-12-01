// TAX-06 acceptance 4: the rows a confirm on base wrote, kept as data so the head can replay a
// receipt that base persisted. A confirm only inserts rows and advances `write_seq`.
import { withRawDatabase } from "../../../infra/test/support/tax-ledger.ts";

type Row = Record<string, unknown>;
/** Rows per table, in table creation order. */
export type TableRows = Record<string, readonly Row[]>;

const tableNames = "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'";

export const tableRows = (filename: string): TableRows =>
  withRawDatabase(filename, (db) => {
    const names = db.prepare(tableNames).pluck().all() as string[];
    return Object.fromEntries(
      names.map((name) => [name, db.prepare(`SELECT * FROM "${name}"`).all() as Row[]]),
    );
  });

/** The rows in `after` that `before` lacks; a replaced row (`write_seq`) counts as new. */
export function newRows(before: TableRows, after: TableRows): TableRows {
  const added = Object.entries(after).map(([name, rows]) => {
    const old = new Set((before[name] ?? []).map((row) => JSON.stringify(row)));
    return [name, rows.filter((row) => !old.has(JSON.stringify(row)))] as const;
  });
  return Object.fromEntries(added.filter(([, rows]) => rows.length > 0));
}

/** Inserts in table creation order, so foreign keys are checked at the commit. */
export function insertRows(filename: string, tables: TableRows): void {
  withRawDatabase(filename, (db) =>
    db.transaction(() => {
      db.pragma("defer_foreign_keys = ON");
      for (const [name, rows] of Object.entries(tables))
        for (const row of rows) {
          const columns = Object.keys(row);
          const sql = `INSERT OR REPLACE INTO "${name}"(${columns.join(",")}) VALUES(${columns.map(() => "?").join(",")})`;
          db.prepare(sql).run(...Object.values(row));
        }
    })(),
  );
}

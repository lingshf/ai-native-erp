// FAMA-02b (D842), FAMA-09 (D880): read-only row-level evidence about teaching-sample companies,
// straight from the database file (a test may read SQL; the generator may not).
import { createHash } from "node:crypto";
import Database from "better-sqlite3";

function withFile<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true, fileMustExist: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/** Hash of every row, in every table, whose `company_id` is `code` (D832-style evidence). */
export function companyRowsHash(filename: string, code: string): string {
  return withFile(filename, (db) => {
    const hash = createHash("sha256");
    const tables = db
      .prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")
      .pluck()
      .all() as string[];
    for (const table of tables) {
      const columns = db.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[];
      if (!columns.some((column) => column.name === "company_id")) continue;
      const order = columns.map((_, index) => index + 1).join(",");
      const rows = db
        .prepare(`SELECT * FROM "${table}" WHERE company_id = ? ORDER BY ${order}`)
        .raw();
      hash.update(`${table}\n${JSON.stringify(rows.all(code))}\n`);
    }
    return hash.digest("hex");
  });
}

/** The operation and source ref of every receipt `company` has, in insertion order. */
export function companyReceipts(filename: string, company: string) {
  return withFile(
    filename,
    (db) =>
      db
        .prepare(
          "SELECT operation, source_ref AS sourceRef FROM receipts WHERE company_id = ? ORDER BY rowid",
        )
        .all(company) as { operation: string; sourceRef: string | null }[],
  );
}

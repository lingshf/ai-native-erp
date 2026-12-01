// Row-level evidence for migration tests (fx design §13.6): every table's columns, the hash of
// every row through a fixed set of columns, and a full migrate-and-verify.
import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { createSqliteStorage } from "../../src/storage/index.ts";

export type Columns = Record<string, string[]>;

export function readOnly<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/** The columns of every user table except schema_migrations. */
export const tableColumns = (filename: string): Columns =>
  readOnly(filename, (db) => {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name<>'schema_migrations' ORDER BY name",
      )
      .pluck()
      .all() as string[];
    const columns = db.prepare("SELECT name FROM pragma_table_info(?)").pluck();
    return Object.fromEntries(tables.map((table) => [table, columns.all(table) as string[]]));
  });

/** The sorted SHA-256 of every row of each table, read through the given columns only. */
export const rowHashes = (filename: string, columns: Columns) =>
  readOnly(filename, (db) =>
    Object.fromEntries(
      Object.entries(columns).map(([table, names]) => [
        table,
        db
          .prepare(`SELECT ${names.map((name) => `"${name}"`).join(",")} FROM "${table}"`)
          .all()
          .map((row) => createHash("sha256").update(JSON.stringify(row)).digest("hex"))
          .sort(),
      ]),
    ),
  );

/** Migrates `filename` to the latest version and verifies the schema. */
export async function migrated(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}

import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { expect, vi } from "vitest";

/**
 * D832 zero-write evidence (test-only). `hash` covers every table in the file: all columns, rows in
 * primary-key order (rowid when a table has none). `changes` is SQLite `total_changes()` sampled on
 * every connection the code under test opened, so in-place rewrites that keep row counts still show.
 */
export interface CompanyDbSnapshot {
  readonly hash: string;
  readonly changes: ReadonlyMap<Database.Database, bigint>;
}

const tracked = new Set<Database.Database>();
let spy: { mockRestore(): void } | undefined;

/** Records every better-sqlite3 connection that prepares a statement until `stop` is called. */
export function trackSqliteConnections(): { stop(): void } {
  const prepare = Database.prototype.prepare;
  spy ??= vi.spyOn(Database.prototype, "prepare").mockImplementation(function (
    this: Database.Database,
    ...args: [string]
  ) {
    tracked.add(this);
    return prepare.apply(this, args);
  });
  return {
    stop() {
      spy?.mockRestore();
      spy = undefined;
      tracked.clear();
    },
  };
}

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;
function cell(value: unknown): unknown {
  if (typeof value === "bigint") return `${value}n`;
  if (Buffer.isBuffer(value)) return `x'${value.toString("hex")}'`;
  return value;
}

function contentHash(filename: string): string {
  const db = new Database(filename, { readonly: true, fileMustExist: true });
  try {
    db.defaultSafeIntegers(true);
    const hash = createHash("sha256");
    const tables = db
      .prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    for (const { name } of tables) {
      const columns = db.prepare(`PRAGMA table_info(${quote(name)})`).all() as {
        name: string;
        pk: bigint;
      }[];
      const keys = columns
        .filter((column) => column.pk > 0n)
        .sort((a, b) => Number(a.pk - b.pk))
        .map((column) => quote(column.name));
      const order = keys.length ? keys.join(",") : "rowid";
      hash.update(`${JSON.stringify([name, columns.map((column) => column.name)])}\n`);
      for (const row of db
        .prepare(`SELECT * FROM ${quote(name)} ORDER BY ${order}`)
        .raw()
        .iterate())
        hash.update(`${JSON.stringify((row as unknown[]).map(cell))}\n`);
    }
    return hash.digest("hex");
  } finally {
    db.close();
  }
}

export function snapshotCompanyDb(filename: string): CompanyDbSnapshot {
  const changes = new Map<Database.Database, bigint>();
  for (const db of tracked)
    if (db.open)
      changes.set(
        db,
        db.prepare("SELECT total_changes()").pluck().safeIntegers(true).get() as bigint,
      );
  return { hash: contentHash(filename), changes };
}

/** Same content hash, and no tracked connection changed a row in between. */
export function writesBetween(before: CompanyDbSnapshot, after: CompanyDbSnapshot) {
  const changed = [...after.changes].filter(([db, n]) => n !== (before.changes.get(db) ?? 0n));
  return { contentChanged: before.hash !== after.hash, connectionsWithChanges: changed.length };
}

/**
 * For a served file whose connections live in SqliteExecutor workers, where `prepare` cannot be
 * tracked: `PRAGMA data_version` on this one held connection changes whenever any other connection
 * commits, so a write that restores the original value still shows. Close it when done.
 */
export function watchCommits(filename: string) {
  const db = new Database(filename, { readonly: true, fileMustExist: true });
  return {
    version: () => db.pragma("data_version", { simple: true }) as number,
    close: () => {
      db.close();
    },
  };
}

/** D832: `work` leaves the file byte-identical and no tracked connection changed a row. */
export async function expectNoWritesTo(filename: string, work: () => Promise<void>) {
  const before = snapshotCompanyDb(filename);
  expect(before.changes.size).toBeGreaterThan(0);
  await work();
  expect(writesBetween(before, snapshotCompanyDb(filename))).toEqual({
    contentChanged: false,
    connectionsWithChanges: 0,
  });
}

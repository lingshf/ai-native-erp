// PERF-SCHEMA (D868): with the migration-file cache warm, every store transaction still compares
// the database's applied-migration rows and live schema, so tampering is rejected; the files are
// read once per process.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { createSqliteStorage } from "../src/storage/index.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";

const reads = vi.hoisted(() => ({ migrations: 0 }));
vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  const readFile: typeof actual.readFile = (async (...args: Parameters<typeof actual.readFile>) => {
    if (String(args[0]).includes("/migrations/sqlite/")) reads.migrations++;
    return actual.readFile(...args);
  }) as typeof actual.readFile;
  return { ...actual, readFile, default: { ...actual, readFile } };
});

let directory: string;
let filename: string;
let store: ReturnType<typeof createMasterDataStore>;
const touch = () => store.read(async () => null);
const rejected = () => expect(touch()).rejects.toMatchObject({ code: "SCHEMA_MISMATCH" });

/** Applies `tamper` through a separate connection, expects rejection, then restores the bytes. */
async function rejects(tamper: string, restore: string) {
  const db = new Database(filename);
  try {
    db.exec(tamper);
    await rejected();
    db.exec(restore);
  } finally {
    db.close();
  }
  await touch();
}

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-schema-cache-"));
  filename = join(directory, "erp.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  store = createMasterDataStore({ filename });
  await touch();
});

afterAll(async () => {
  await store?.close();
  await rm(directory, { recursive: true, force: true });
});

test("warm reads do not re-read migration files", async () => {
  const warm = reads.migrations;
  expect(warm).toBeGreaterThan(0);
  for (let n = 0; n < 5; n++) await touch();
  expect(reads.migrations).toBe(warm);
});

test("a tampered applied-migration checksum is rejected with the cache warm", async () => {
  const db = new Database(filename, { readonly: true });
  const { checksum } = db
    .prepare("SELECT checksum FROM schema_migrations WHERE version=1")
    .get() as {
    checksum: string;
  };
  db.close();
  await rejects(
    `UPDATE schema_migrations SET checksum='${"f".repeat(64)}' WHERE version=1`,
    `UPDATE schema_migrations SET checksum='${checksum}' WHERE version=1`,
  );
});

test("a tampered schema fingerprint or structural drift is rejected with the cache warm", async () => {
  const db = new Database(filename, { readonly: true });
  const { version, fingerprint } = db
    .prepare(
      "SELECT version, schema_fingerprint AS fingerprint FROM schema_migrations ORDER BY version DESC LIMIT 1",
    )
    .get() as { version: number; fingerprint: string };
  db.close();
  await rejects(
    `UPDATE schema_migrations SET schema_fingerprint='${"0".repeat(64)}' WHERE version=${version}`,
    `UPDATE schema_migrations SET schema_fingerprint='${fingerprint}' WHERE version=${version}`,
  );
  await rejects("CREATE TABLE unexpected_drift(id INTEGER)", "DROP TABLE unexpected_drift");
  await rejects(
    "ALTER TABLE companies ADD COLUMN unexpected TEXT",
    "ALTER TABLE companies DROP COLUMN unexpected",
  );
});

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MasterDataService, type MasterDataRepository } from "@erp/core/application";
import { afterEach } from "vitest";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore, masterDataRepository } from "../../src/storage/master-data.ts";
import { sqliteBackend } from "../../src/storage/sqlite.ts";
import type { Connection } from "../../src/storage/types.ts";

// List-interpretation read counting (AI-19 D1026, AI-20 D1032), in two layers on real SQLite: each
// repository call by name, and every SQL statement executed on the connection beneath it.

/**
 * Registers the file's cleanup and returns `ledger(company, write)`: a migrated ledger in a fresh
 * directory with `company` (CNY, scale 2, 2026) whose rows `write` then adds straight to the file.
 */
export function migratedLedgers(prefix: string) {
  const directories: string[] = [];
  afterEach(async () => {
    for (const directory of directories.splice(0))
      await rm(directory, { recursive: true, force: true });
  });
  return async function ledger(company: string, write: (filename: string) => void) {
    const directory = await mkdtemp(join(tmpdir(), prefix));
    directories.push(directory);
    const filename = join(directory, "ledger.sqlite");
    const storage = createSqliteStorage({ filename });
    try {
      await storage.migrate();
    } finally {
      await storage.close();
    }
    const store = createMasterDataStore({ filename });
    try {
      const master = new MasterDataService(store);
      await master.initialize(2026);
      await master.createCompany({
        code: company,
        name: "Synthetic",
        currency: "CNY",
        scale: 2,
        year: 2026,
        closeMode: "annual",
      });
    } finally {
      await store.close();
    }
    write(filename);
    return filename;
  };
}

/** Counts every SQL statement executed on `inner`. */
function countedConnection(inner: Connection) {
  const statements: string[] = [];
  const db: Connection = {
    ...inner,
    query: (text, parameters) => {
      statements.push(text);
      return inner.query(text, parameters);
    },
  };
  return { db, statements };
}

/** Records each repository call by name and the statements the `summary` call executes. */
function countedRepository(
  inner: MasterDataRepository,
  statements: readonly string[],
  summary: keyof MasterDataRepository,
) {
  const calls: string[] = [];
  let perSummary = 0;
  const repo = new Proxy(inner, {
    get(target, name, receiver) {
      const value = Reflect.get(target, name, receiver);
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        calls.push(String(name));
        const before = statements.length;
        const result = await value.apply(target, args);
        if (name === summary) perSummary = statements.length - before;
        return result;
      };
    },
  });
  return { repo, calls, perSummary: () => perSummary };
}

/**
 * Runs `read` on a counted repository over a read-only connection to `filename`; returns its
 * result, the repository calls in order, the statement total and the statements of `summary`.
 */
export async function countedRead<T>(
  filename: string,
  summary: keyof MasterDataRepository,
  read: (repo: MasterDataRepository) => Promise<T>,
) {
  const backend = sqliteBackend({ filename, readonly: true });
  const connection = await backend.acquire(true, false);
  try {
    const { db, statements } = countedConnection(connection);
    const counted = countedRepository(masterDataRepository(db), statements, summary);
    const result = await read(counted.repo);
    return {
      result,
      calls: counted.calls,
      statements: statements.length,
      perSummary: counted.perSummary(),
    };
  } finally {
    await connection.release();
    await backend.close();
  }
}

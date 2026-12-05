import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { StorageError } from "@erp/core/application/storage";

/** The normalized SQL of one shipped migration file and its SHA-256 checksum. */
export type MigrationFile = { readonly sql: string; readonly checksum: string };

export function normalizeMigration(text: string): string {
  const normalized = text.replaceAll("\r\n", "\n");
  if (normalized.includes("\r") || normalized.includes("\uFEFF"))
    throw new StorageError("SCHEMA_MISMATCH");
  return normalized;
}

async function readMigration(filename: string): Promise<MigrationFile> {
  let sql: string;
  try {
    const bytes = await readFile(new URL(`../../migrations/sqlite/${filename}`, import.meta.url));
    sql = normalizeMigration(
      new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes),
    );
  } catch {
    throw new StorageError("SCHEMA_MISMATCH");
  }
  return { sql, checksum: createHash("sha256").update(sql, "utf8").digest("hex") };
}

const files = new Map<string, Promise<MigrationFile>>();

/**
 * D868: shipped migration files are immutable for the life of a process, so each is read,
 * normalized and hashed once. A failed read is not kept, so the next call retries. Only this
 * file-derived half is cached; callers still compare it with the database on every transaction.
 */
export function migrationFile(filename: string): Promise<MigrationFile> {
  const cached = files.get(filename);
  if (cached) return cached;
  const loading = readMigration(filename);
  files.set(filename, loading);
  loading.catch(() => files.delete(filename));
  return loading;
}

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";

/**
 * A migrated ledger in a fresh directory, with executor options whose `filename` reads listed in
 * `swapped` return `swap(filename)` instead: read n is the n-th worker's workerData (1 is the
 * writer, 2 and 3 are the readers).
 */
export async function swappedLedger(
  swapped: number[],
  swap: (filename: string) => unknown,
  testGate?: SharedArrayBuffer,
) {
  const fresh = await mkdtemp(join(tmpdir(), "erp-worker-start-"));
  const filename = join(fresh, "ledger.sqlite");
  const storage = createSqliteStorage({ filename });
  await storage.migrate().finally(() => storage.close());
  let reads = 0;
  const options = {
    get filename() {
      reads += 1;
      return (swapped.includes(reads) ? swap(filename) : filename) as string;
    },
    readers: 2,
    ...(testGate ? { testGate } : {}),
  };
  return { fresh, options };
}

/**
 * FLAKE-14 (D952): runs `run` on an initialized executor whose readers `swapped` get a relative
 * path, which passes worker startup (no test gate) but makes their services fail to load; their
 * replacements read the real path. `read` lists companies, a light read.
 */
export async function withFailingReaders(
  swapped: number[],
  run: (read: () => Promise<unknown>, failing: SqliteExecutor) => Promise<void>,
) {
  const { fresh, options } = await swappedLedger(swapped, () => "ledger.sqlite");
  const failing = await SqliteExecutor.create(options);
  try {
    await failing.execute("masterData", "initialize", [2026]);
    await run(() => failing.execute("masterData", "companies", [{ limit: 1 }]), failing);
  } finally {
    await failing.close();
    await rm(fresh, { recursive: true });
  }
}

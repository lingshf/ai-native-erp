// PERF-SCHEMA (D868): the store.read floor — an empty read transaction, which still runs the full
// inspectSchema check. Standalone evidence (not in the PR suite):
//   node packages/infra/bench/store-read-floor.ts
// Run the same file on the base commit for the "before" numbers. Prints the first (cold) read and
// p50/p95 of the warm reads that follow, on a freshly migrated empty database.
import { mkdtemp, rm } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { createSqliteStorage } from "../src/storage/index.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";

const warmups = 10;
const samples = 200;

function percentile(sorted: readonly number[], p: number): number {
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

async function timed(work: () => Promise<unknown>): Promise<number> {
  const started = performance.now();
  await work();
  return performance.now() - started;
}

const directory = await mkdtemp(join(tmpdir(), "erp-read-floor-"));
try {
  const filename = join(directory, "erp.sqlite");
  const storage = createSqliteStorage({ filename });
  await storage.migrate();
  await storage.close();
  const store = createMasterDataStore({ filename });
  try {
    const read = () => store.read(async () => null);
    const cold = await timed(read);
    for (let n = 0; n < warmups; n++) await read();
    const warm: number[] = [];
    for (let n = 0; n < samples; n++) warm.push(await timed(read));
    warm.sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        bench: "store.read floor (D868)",
        node: process.version,
        os: `${process.platform} ${release()}`,
        cpu: cpus()[0]?.model,
        samples,
        coldMs: Number(cold.toFixed(2)),
        p50Ms: Number(percentile(warm, 50).toFixed(2)),
        p95Ms: Number(percentile(warm, 95).toFixed(2)),
      }),
    );
  } finally {
    await store.close();
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}

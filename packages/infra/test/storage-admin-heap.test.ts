import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { test } from "vitest";
import { storageAdminWorker } from "../../../scripts/migration-rehearsal-probe.mjs";
import {
  hasStorageAdminHeap,
  STORAGE_ADMIN_HEAP_FLAG,
  storageAdminExecArgv,
} from "../../../scripts/storage-admin-heap.mjs";

const root = resolve(import.meta.dirname, "..", "..", "..");

function heapSizeLimit(execArgv: string[]): number {
  const node = spawnSync(
    process.execPath,
    [...execArgv, "-p", "require('node:v8').getHeapStatistics().heap_size_limit"],
    { encoding: "utf8" },
  );
  assert.equal(node.status, 0, node.stderr);
  return Number(node.stdout);
}

test("storage-admin runs its command with the Bench step child's Node flags and heap limit (D1004)", () => {
  const benchChild = storageAdminExecArgv();
  const worker = storageAdminWorker(root);
  assert.deepEqual(worker.execArgv, benchChild);
  assert.equal(worker.heapSizeLimit, heapSizeLimit(benchChild));
  assert.equal(worker.heapSizeLimit, heapSizeLimit([STORAGE_ADMIN_HEAP_FLAG]));
});

test("a caller's own old-space flag is replaced by the fixed one", () => {
  assert.equal(hasStorageAdminHeap(["--max-old-space-size=4096"]), false);
  const execArgv = storageAdminExecArgv(["--max_old_space_size=4096", "--no-warnings"]);
  assert.deepEqual(execArgv, ["--no-warnings", STORAGE_ADMIN_HEAP_FLAG]);
  assert.equal(hasStorageAdminHeap(execArgv), true);
});

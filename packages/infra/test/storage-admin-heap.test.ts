import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "vitest";
import {
  fixedHeapSizeLimit,
  storageAdminWorker,
} from "../../../scripts/migration-rehearsal-probe.mjs";
import {
  hasStorageAdminHeap,
  STORAGE_ADMIN_HEAP_FLAG,
  storageAdminLaunch,
} from "../../../scripts/storage-admin-heap.mjs";

const root = resolve(import.meta.dirname, "..", "..", "..");
const { NODE_OPTIONS: _ignored, ...cleanEnv } = process.env;
const PERCENTAGE = "--max-old-space-size-percentage=1";

test("storage-admin runs its command with the Bench step child's launch settings and the fixed limit (D1004)", () => {
  const benchChild = storageAdminLaunch();
  const worker = storageAdminWorker(root);
  assert.deepEqual(worker.execArgv, benchChild.execArgv);
  assert.equal(worker.nodeOptions, benchChild.env.NODE_OPTIONS ?? null);
  assert.equal(worker.heapSizeLimit, fixedHeapSizeLimit());
});

test("heap-limit flags and NODE_OPTIONS from the caller cannot override the fixed limit", () => {
  const fixed = fixedHeapSizeLimit();
  const direct = storageAdminWorker(root, {
    execArgv: [PERCENTAGE, "--max-old-space-size=4096"],
    env: cleanEnv,
  });
  assert.deepEqual(direct.execArgv, [STORAGE_ADMIN_HEAP_FLAG]);
  assert.equal(direct.heapSizeLimit, fixed);
  const inherited = storageAdminWorker(root, {
    execArgv: [],
    env: { ...cleanEnv, NODE_OPTIONS: `${PERCENTAGE} --max-heap-size=4096 --no-warnings` },
  });
  assert.equal(inherited.nodeOptions, "--no-warnings");
  assert.equal(inherited.heapSizeLimit, fixed);
});

test("the fixed flag only counts when it is the process's sole heap-limit setting", () => {
  const env = { NODE_OPTIONS: PERCENTAGE };
  assert.equal(hasStorageAdminHeap({ execArgv: [STORAGE_ADMIN_HEAP_FLAG], env }), false);
  assert.equal(
    hasStorageAdminHeap({ execArgv: [PERCENTAGE, STORAGE_ADMIN_HEAP_FLAG], env: {} }),
    false,
  );
  assert.deepEqual(storageAdminLaunch({ execArgv: ["--max_old_space_size=4096"], env }), {
    execArgv: [STORAGE_ADMIN_HEAP_FLAG],
    env: {},
  });
});

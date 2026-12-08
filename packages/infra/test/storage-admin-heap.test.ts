import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { test } from "vitest";
import { storageAdminWorker } from "../../../scripts/migration-rehearsal-probe.mjs";
import {
  expectedHeapSizeLimit,
  storageAdminExecArgv,
} from "../../../scripts/storage-admin-heap.mjs";

const root = resolve(import.meta.dirname, "..", "..", "..");
const { NODE_OPTIONS: _notInherited, ...cleanEnv } = process.env;

test("by default storage-admin runs with the fixed limit and the Bench step child's flags (D1004)", () => {
  const worker = storageAdminWorker(root, { execArgv: [], env: cleanEnv });
  assert.deepEqual(worker.execArgv, storageAdminExecArgv([]));
  assert.equal(worker.heapSizeLimit, expectedHeapSizeLimit());
  const entry = spawnSync(process.execPath, ["scripts/storage-admin.mjs", "--help"], {
    cwd: root,
    encoding: "utf8",
    env: cleanEnv,
  });
  assert.equal(entry.status, 0, entry.stderr);
  assert.doesNotMatch(entry.stderr, /D1004/);
});

test("a heap setting in NODE_OPTIONS is left alone, and storage-admin warns and continues", () => {
  const env = { ...cleanEnv, NODE_OPTIONS: "--max-old-space-size-percentage=1" };
  const worker = storageAdminWorker(root, { execArgv: [], env });
  assert.equal(worker.nodeOptions, env.NODE_OPTIONS);
  assert.notEqual(worker.heapSizeLimit, expectedHeapSizeLimit());
  const entry = spawnSync(process.execPath, ["scripts/storage-admin.mjs", "--help"], {
    cwd: root,
    encoding: "utf8",
    env,
  });
  assert.equal(entry.status, 0, entry.stderr);
  assert.match(entry.stderr, new RegExp(`heap_size_limit is ${worker.heapSizeLimit} B.*D1004`));
  assert.match(entry.stdout, /storage-admin/);
});

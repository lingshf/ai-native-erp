import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { test } from "vitest";
import { storageAdminWorker } from "../../../scripts/migration-rehearsal-probe.mjs";
import {
  expectedHeapSizeLimit,
  storageAdminExecArgv,
  withoutNodeOptions,
} from "../../../scripts/storage-admin-heap.mjs";

const root = resolve(import.meta.dirname, "..", "..", "..");
const cleanEnv = withoutNodeOptions(process.env);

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

// Windows environment names ignore case, so Node also reads a lower-case `node_options` there.
const spellings =
  process.platform === "win32" ? ["NODE_OPTIONS", "node_options"] : ["NODE_OPTIONS"];

test.each(spellings)(
  "a heap setting in %s is left alone, and storage-admin warns and continues",
  (name) => {
    const env = { ...cleanEnv, [name]: "--max-old-space-size-percentage=1" };
    const worker = storageAdminWorker(root, { execArgv: [], env });
    assert.equal(worker.nodeOptions, env[name]);
    assert.notEqual(worker.heapSizeLimit, expectedHeapSizeLimit());
    const entry = spawnSync(process.execPath, ["scripts/storage-admin.mjs", "--help"], {
      cwd: root,
      encoding: "utf8",
      env,
    });
    assert.equal(entry.status, 0, entry.stderr);
    assert.match(entry.stderr, new RegExp(`heap_size_limit is ${worker.heapSizeLimit} B.*D1004`));
    assert.match(entry.stdout, /storage-admin/);
  },
);

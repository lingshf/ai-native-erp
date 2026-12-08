// D1004: storage-admin work runs with a fixed V8 old-space limit, set here once for both the
// product entry (`storage-admin.mjs`) and the Bench processes that measure it. Observed (D1004
// receipts): with Node's default limit (4 GiB on the 16 GB CI hosts) identical imports peaked
// 100+ MiB apart in RSS. That this comes from V8's old-generation growth timing is D1004's
// unverified hypothesis; fixing the limit is the experiment it approved. The limit applies to
// V8's old space only, not to the whole heap, RSS or the size of the input.
import { spawnSync } from "node:child_process";
import { getHeapStatistics } from "node:v8";

export const STORAGE_ADMIN_MAX_OLD_SPACE_MIB = 1024;
export const STORAGE_ADMIN_HEAP_FLAG = `--max-old-space-size=${STORAGE_ADMIN_MAX_OLD_SPACE_MIB}`;

/** Node flags for a storage-admin process: the caller's, then the fixed flag (last one wins). */
export function storageAdminExecArgv(execArgv = process.execArgv) {
  return [...execArgv, STORAGE_ADMIN_HEAP_FLAG];
}

/** True when this process was started by `storageAdminExecArgv` (the entry need not re-launch). */
export const startedWithStorageAdminHeap = (execArgv = process.execArgv) =>
  execArgv.at(-1) === STORAGE_ADMIN_HEAP_FLAG;

/** `env` without NODE_OPTIONS under any spelling (Windows environment names ignore case). */
export const withoutNodeOptions = (env) =>
  Object.fromEntries(Object.entries(env).filter(([name]) => name.toUpperCase() !== "NODE_OPTIONS"));

/**
 * Raw `heap_size_limit` that the fixed flag gives on this Node build: read from a plain Node
 * process with no other heap setting, because the value depends on the Node/V8 version.
 */
export function expectedHeapSizeLimit() {
  const node = spawnSync(
    process.execPath,
    [STORAGE_ADMIN_HEAP_FLAG, "-p", "require('node:v8').getHeapStatistics().heap_size_limit"],
    { encoding: "utf8", env: withoutNodeOptions(process.env) },
  );
  if (node.status !== 0) throw new Error(`cannot read the expected heap limit:\n${node.stderr}`);
  return Number(node.stdout);
}

/**
 * Warning text when the running process does not have the fixed limit, e.g. because a heap
 * setting in NODE_OPTIONS overrides it; null when it does.
 */
export function storageAdminHeapWarning(
  actual = getHeapStatistics().heap_size_limit,
  expected = expectedHeapSizeLimit(),
) {
  if (actual === expected) return null;
  return (
    `warning: V8 heap_size_limit is ${actual} B, not the ${expected} B that ` +
    `${STORAGE_ADMIN_HEAP_FLAG} gives (D1004). A heap setting in NODE_OPTIONS or on the ` +
    "command line overrides it; continuing with the actual limit."
  );
}

// D1004: storage-admin work runs with a fixed V8 old-space limit, set here once for both the
// product entry (`storage-admin.mjs`) and the Bench processes that measure it. Observed (D1004
// receipts): with Node's default limit (4 GiB on the 16 GB CI hosts) identical imports peaked
// 100+ MiB apart in RSS. That this comes from V8's old-generation growth timing is D1004's
// unverified hypothesis; fixing the limit is the experiment it approved. The limit applies to
// V8's old space only, not to the whole heap, RSS or the size of the input.
export const STORAGE_ADMIN_MAX_OLD_SPACE_MIB = 1024;
export const STORAGE_ADMIN_HEAP_FLAG = `--max-old-space-size=${STORAGE_ADMIN_MAX_OLD_SPACE_MIB}`;

// Node/V8 settings that change the heap limit. A copy in the caller's flags or NODE_OPTIONS
// would override or rescale the fixed flag (e.g. `--max-old-space-size-percentage`).
const HEAP_LIMIT = "--(?:max[-_]old[-_]space[-_]size(?:[-_]percentage)?|max[-_]heap[-_]size)";
const HEAP_LIMIT_FLAG = new RegExp(`^${HEAP_LIMIT}(?:=|$)`);
const HEAP_LIMIT_OPTION = new RegExp(String.raw`(?<=^|\s)${HEAP_LIMIT}(?:=\S*)?(?=\s|$)`, "g");

const withoutHeapLimit = (nodeOptions) =>
  nodeOptions.replace(HEAP_LIMIT_OPTION, "").replace(/\s+/g, " ").trim();

/**
 * Node flags and environment for a storage-admin process: the caller's, with every heap-limit
 * setting (flags and NODE_OPTIONS) replaced by the one fixed flag.
 */
export function storageAdminLaunch({ execArgv, env } = process) {
  const { NODE_OPTIONS, ...rest } = env;
  const nodeOptions = withoutHeapLimit(NODE_OPTIONS ?? "");
  return {
    execArgv: [...execArgv.filter((flag) => !HEAP_LIMIT_FLAG.test(flag)), STORAGE_ADMIN_HEAP_FLAG],
    env: nodeOptions ? { ...rest, NODE_OPTIONS: nodeOptions } : rest,
  };
}

/** True when the fixed flag is this process's only heap-limit setting. */
export function hasStorageAdminHeap({ execArgv, env } = process) {
  const heapFlags = execArgv.filter((flag) => HEAP_LIMIT_FLAG.test(flag));
  const nodeOptions = env.NODE_OPTIONS ?? "";
  return (
    heapFlags.length === 1 &&
    heapFlags[0] === STORAGE_ADMIN_HEAP_FLAG &&
    withoutHeapLimit(nodeOptions) === nodeOptions.replace(/\s+/g, " ").trim()
  );
}

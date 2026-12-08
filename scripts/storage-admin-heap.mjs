// D1004: storage-admin work runs with a fixed V8 old-space limit. With Node's default limit
// (4 GiB on the 16 GB CI hosts) V8 may grow the old generation to 4x the live heap before a full
// collection, so identical import runs peaked 100+ MiB apart in RSS. Under V8's large-heap
// threshold the growing factor is capped between 1.3x and 2x instead (heap-controller.cc,
// MaxGrowingFactor). 1024 MiB still leaves ~3x headroom over the import's heap peak (about
// 300 MiB for 1M GL lines + 100k opening items).
export const STORAGE_ADMIN_MAX_OLD_SPACE_MIB = 1024;
export const STORAGE_ADMIN_HEAP_FLAG = `--max-old-space-size=${STORAGE_ADMIN_MAX_OLD_SPACE_MIB}`;

const OLD_SPACE_FLAG = /^--max[-_]old[-_]space[-_]size(=|$)/;

/** The caller's Node flags with any old-space limit replaced by the fixed one (last flag wins). */
export function storageAdminExecArgv(execArgv = process.execArgv) {
  return [...execArgv.filter((flag) => !OLD_SPACE_FLAG.test(flag)), STORAGE_ADMIN_HEAP_FLAG];
}

/** True when this process was started with the fixed limit as its effective old-space flag. */
export function hasStorageAdminHeap(execArgv = process.execArgv) {
  return execArgv.findLast((flag) => OLD_SPACE_FLAG.test(flag)) === STORAGE_ADMIN_HEAP_FLAG;
}

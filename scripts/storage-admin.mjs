import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { hasStorageAdminHeap, storageAdminExecArgv } from "./storage-admin-heap.mjs";

if (hasStorageAdminHeap()) {
  const { runStorageAdmin } = await import("./storage-admin-main.mjs");
  process.exitCode = await runStorageAdmin(process.argv.slice(2), {
    stdout: (line) => console.log(line),
    stderr: (line) => console.error(line),
  });
} else {
  // V8 fixes its heap limit at startup, so the fixed limit (D1004) needs a fresh process.
  const worker = spawnSync(
    process.execPath,
    [...storageAdminExecArgv(), fileURLToPath(import.meta.url), ...process.argv.slice(2)],
    { stdio: "inherit" },
  );
  if (worker.error) throw worker.error;
  process.exitCode = worker.status ?? 1;
}

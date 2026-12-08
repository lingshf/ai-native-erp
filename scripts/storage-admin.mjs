import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { hasStorageAdminHeap, storageAdminLaunch } from "./storage-admin-heap.mjs";

if (hasStorageAdminHeap()) {
  const { runStorageAdmin } = await import("./storage-admin-main.mjs");
  process.exitCode = await runStorageAdmin(process.argv.slice(2), {
    stdout: (line) => console.log(line),
    stderr: (line) => console.error(line),
  });
} else {
  // V8 fixes its heap limit at startup, so the fixed limit (D1004) needs a fresh process.
  const { execArgv, env } = storageAdminLaunch();
  const worker = spawnSync(
    process.execPath,
    [...execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2)],
    { stdio: "inherit", env },
  );
  if (worker.error) throw worker.error;
  // Pass the worker's ending on: same exit code, or the same signal where the OS supports it.
  if (worker.signal) process.kill(process.pid, worker.signal);
  process.exitCode = worker.status ?? 1;
}

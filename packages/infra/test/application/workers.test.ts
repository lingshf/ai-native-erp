import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { channel } from "node:diagnostics_channel";
import { spawnSync } from "node:child_process";
import { Worker } from "node:worker_threads";
import Database from "better-sqlite3";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { accountsPageSchema, errorSchema, reportSchema } from "@erp/core/contracts";
import { StorageError } from "@erp/core/application";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { SqliteExecutor, type ExecutorOptions } from "../../src/workers/executor.ts";
import type { SchedulerEvent } from "../../src/workers/protocol.ts";
import { createApi } from "../../src/http/index.ts";
import { swappedLedger, withFailingReaders } from "../support/worker-ledger.ts";

let directory: string;
let executor: SqliteExecutor;
let api: Awaited<ReturnType<typeof createApi>>;
let base: string;
const gate = new Int32Array(new SharedArrayBuffer(8));
const events: SchedulerEvent[] = [];
const diagnostics = channel("erp.sqlite.scheduler");
const observe = (value: unknown) => events.push(value as SchedulerEvent);
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-worker-test-"));
  const filename = join(directory, "ledger.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  gate.fill(0);
  events.length = 0;
  diagnostics.subscribe(observe);
  executor = await SqliteExecutor.create({
    filename,
    readers: 2,
    testGate: gate.buffer as SharedArrayBuffer,
  });
  await executor.execute("masterData", "initialize", [2026]);
  // FLAKE-14: readers load their services in the background after `ready`; two concurrent
  // light reads reach both readers, so the cases below time lane scheduling, not loading.
  const page = [{ limit: 1 }] as const;
  await Promise.all([
    executor.execute("masterData", "companies", page),
    executor.execute("masterData", "companies", page),
  ]);
  events.length = 0;
  api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    ...executor.services(),
    logError: () => {},
  });
  base = await api.listen();
});
afterEach(async () => {
  Atomics.store(gate, 1, 1);
  Atomics.notify(gate, 1);
  await api?.close();
  await executor?.close();
  diagnostics.unsubscribe(observe);
  await rm(directory, { recursive: true, force: true });
});
it("reserves a read worker for real HTTP SQLite light reads while a signalled heavy SQLite query runs", async () => {
  const path = `${base}/api/v1/reports/trial?company=DEFAULT&month=2026-01`;
  const first = fetch(path);
  const second = fetch(path);
  try {
    await vi.waitFor(
      () => {
        expect(Atomics.load(gate, 0)).toBe(1);
        expect(events.some((event) => event.runningHeavy === 1 && event.queuedHeavy === 1)).toBe(
          true,
        );
      },
      { interval: 1 },
    );
    const health = await fetch(`${base}/api/v1/health`);
    expect(health.status).toBe(200);
    await health.arrayBuffer();
    const accounts = await fetch(`${base}/api/v1/accounts?company=DEFAULT&limit=5`);
    expect(accounts.status).toBe(200);
    expect(accountsPageSchema.parse(await accounts.json()).items).toHaveLength(5);
    expect(Atomics.load(gate, 0)).toBe(1);
    const starts = events.filter((event) => event.event === "start" && event.lane === "heavy");
    expect(starts).toHaveLength(1);
    const lightFinished = events.find(
      (event) => event.event === "finish" && event.lane === "light",
    );
    expect(lightFinished).toBeDefined();
    expect(lightFinished?.workerId).not.toBe(starts[0]?.workerId);
  } finally {
    Atomics.store(gate, 1, 1);
    Atomics.notify(gate, 1);
  }
  for (const response of await Promise.all([first, second])) {
    expect(response.status).toBe(200);
    expect(reportSchema.parse(await response.json()).reconciliation.allPass).toBe(true);
  }
  const guard = new URL("../../src/workers/main-thread-guard.ts", import.meta.url).href;
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `await import(${JSON.stringify(guard)}); const {createRequire}=await import('node:module'); try {createRequire(import.meta.url)('better-sqlite3'); process.exitCode=1;} catch(error) {if(error.message!=='SQLite is restricted to storage workers') throw error;}`,
    ],
    { encoding: "utf8" },
  );
  expect(result.status, result.stderr).toBe(0);
}, 15000);
it("returns a safe HTTP 503 after writer loss without replay, then rebuilds and accepts the next write", async () => {
  await executor.terminateWriterForTest();
  const command = {
    code: "RECOVER",
    name: "Synthetic",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "annual",
  };
  const write = () =>
    fetch(`${base}/api/v1/companies`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(command),
    });
  const failed = await write();
  expect(failed.status).toBe(503);
  expect(errorSchema.parse(await failed.json())).toMatchObject({
    code: "UNAVAILABLE",
    retryable: true,
  });
  const recovered = await write();
  expect(recovered.status).toBe(201);
  expect(await recovered.json()).toMatchObject({ code: "RECOVER", revision: 1 });
  const accounts = await fetch(`${base}/api/v1/accounts?company=RECOVER&limit=5`);
  expect(accounts.status).toBe(200);
  expect(accountsPageSchema.parse(await accounts.json()).items).toHaveLength(5);
}, 15000);

/** Starts an executor while recording every Worker it constructs and listens to. */
async function createCapturing(options: ExecutorOptions) {
  const workers = new Set<Worker>();
  const on = Worker.prototype.on;
  // Node's own constructor also calls `on`, before a workerData clone can fail; only the
  // executor subscribes to "message", so that event identifies the workers it owns.
  const spy = vi.spyOn(Worker.prototype, "on").mockImplementation(function (this: Worker, ...args) {
    if (args[0] === "message") workers.add(this);
    return on.apply(this, args);
  });
  const ready = events.length;
  try {
    const error = await SqliteExecutor.create(options).then(
      () => undefined,
      (reason: unknown) => reason,
    );
    const readyCount = events.slice(ready).filter((event) => event.event === "ready").length;
    return { error, workers: [...workers], readyCount };
  } finally {
    spy.mockRestore();
  }
}

it("stops every started worker and rethrows the writer's startup error (D930)", async () => {
  // Not an ERP file: the writer's schema check fails while the gated readers, which open the
  // file at startup, become ready concurrently.
  const foreign = await mkdtemp(join(tmpdir(), "erp-worker-start-"));
  const filename = join(foreign, "foreign.sqlite");
  new Database(filename).exec("CREATE TABLE t (x)").close();
  const started = await createCapturing({
    filename,
    readers: 2,
    testGate: new SharedArrayBuffer(8),
  });
  expect(started.error).toBeInstanceOf(StorageError);
  expect(started.error).toMatchObject({ code: "STORAGE_FAILURE" });
  expect(started.workers).toHaveLength(3);
  expect(started.readyCount).toBe(2);
  expect(started.workers.map((worker) => worker.threadId)).toEqual([-1, -1, -1]);
  // No reader kept the file open (an open handle makes this fail on Windows).
  await rm(foreign, { recursive: true });
});

it("stops every started worker when a Worker constructor throws (D930)", async () => {
  // The first reader's workerData is a function, which cannot be cloned, so `new Worker` throws
  // synchronously while the writer and the other reader start.
  const gated = new SharedArrayBuffer(8);
  const { fresh, options } = await swappedLedger([2], (filename) => () => filename, gated);
  const started = await createCapturing(options);
  expect(started.error).toMatchObject({ name: "DataCloneError" });
  expect(started.workers).toHaveLength(2);
  expect(started.readyCount).toBe(2);
  expect(started.workers.map((worker) => worker.threadId)).toEqual([-1, -1]);
  await rm(fresh, { recursive: true });
});

// FLAKE-14 (D952): a reader posts `ready` before its services load, so a load failure reaches
// the executor as `startup-error` from a ready reader. Only that request may fail.
it("fails only the request of a reader whose services cannot load, then replaces it", () =>
  withFailingReaders([2], async (read) => {
    events.length = 0;
    const settled = await Promise.allSettled([read(), read(), read()]);
    expect(settled.map((result) => result.status)).toEqual(["rejected", "fulfilled", "fulfilled"]);
    expect(settled[0]).toMatchObject({ reason: { code: "STORAGE_FAILURE" } });
    await vi.waitFor(() =>
      expect(events.some((event) => event.event === "ready" && event.workerId === 1)).toBe(true),
    );
    events.length = 0;
    await expect(Promise.all([read(), read()])).resolves.toHaveLength(2);
    const served = events.filter((event) => event.event === "finish").map((e) => e.workerId);
    expect(served.sort()).toEqual([1, 2]);
  }));

// During close a failed reader is not restarted: a healthy reader drains the queue, and once no
// reader is left the queued reads fail, so neither they nor close() can hang.
it.each([
  { bad: [2], statuses: ["rejected", "fulfilled", "fulfilled"] },
  { bad: [2, 3], statuses: ["rejected", "rejected", "rejected"] },
])("settles queued reads and close() when readers $bad cannot load during close", (cases) =>
  withFailingReaders(cases.bad, async (read, failing) => {
    const reads = [read(), read(), read()];
    const closed = failing.close();
    const settled = await Promise.allSettled(reads);
    expect(settled.map((result) => result.status)).toEqual(cases.statuses);
    for (const result of settled.filter((item) => item.status === "rejected"))
      expect(result).toMatchObject({ reason: { code: "STORAGE_FAILURE" } });
    await expect(closed).resolves.toBeUndefined();
  }),
);

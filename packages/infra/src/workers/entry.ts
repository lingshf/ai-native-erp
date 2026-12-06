import { type MessagePort, parentPort, workerData } from "node:worker_threads";
import Database from "better-sqlite3";
import { StorageError } from "@erp/core/application/storage";
import type { WorkerConfiguration, WorkRequest } from "./protocol.ts";
import type { WorkerServices } from "./services.ts";

type Loaded = typeof import("./services.ts") & WorkerServices;

if (!parentPort) throw new Error("SQLite worker requires a parent");
const port: MessagePort = parentPort;
const config: WorkerConfiguration = workerData;
let testDatabase: Database.Database | undefined;
let loading: Promise<Loaded> | undefined;

/**
 * FLAKE-14: the only place the services module graph is loaded, at most once per worker: by
 * the writer before `ready`, by a reader in the background right after `ready`. Executor
 * startup therefore waits only for the writer's graph, not for every reader's.
 */
function services(): Promise<Loaded> {
  loading ??= import("./services.ts").then((module) => ({
    ...module,
    ...module.createWorkerServices(config),
  }));
  return loading;
}

async function close() {
  await loading?.then((loaded) => loaded.close()).catch(() => {});
  testDatabase?.close();
}

/** Blocks a heavy read inside SQLite until the test releases the gate (worker tests only). */
function openTestGate(testGate: SharedArrayBuffer) {
  const gate = new Int32Array(testGate);
  const database = new Database(config.filename, { readonly: true, fileMustExist: true });
  database.pragma("query_only = ON");
  database.function("erp_test_wait", () => {
    Atomics.store(gate, 0, 1);
    Atomics.notify(gate, 0);
    if (Atomics.wait(gate, 1, 0, 30_000) === "timed-out" || Atomics.load(gate, 1) !== 1)
      throw new StorageError("STORAGE_FAILURE");
    Atomics.store(gate, 0, 2);
    return 1;
  });
  return database;
}

async function answer(message: WorkRequest) {
  const { applicationLanes, safeWorkerError, services: targets } = await services();
  try {
    const { service, method, args, id } = message;
    const lanes = applicationLanes[service];
    if (!lanes || !Object.hasOwn(lanes, method)) throw new StorageError("STORAGE_FAILURE");
    const lane = Reflect.get(lanes, method);
    if ((lane === "write") !== config.writer) throw new StorageError("STORAGE_FAILURE");
    if (testDatabase && lane === "heavy") testDatabase.prepare("SELECT erp_test_wait()").get();
    const target = targets[service];
    const callable: unknown = Reflect.get(target, method);
    if (typeof callable !== "function") throw new StorageError("STORAGE_FAILURE");
    const value: unknown = await Reflect.apply(callable, target, args);
    port.postMessage({ type: "result", id, value });
  } catch (error) {
    port.postMessage({ type: "error", id: message.id, error: safeWorkerError(error) });
  }
}

try {
  if (config.writer) await (await services()).verifySchema(config.filename);
  if (config.testGate && !config.writer) testDatabase = openTestGate(config.testGate);
  port.on("message", async (message: WorkRequest | { type: "close" }) => {
    if (message.type === "close") {
      await close();
      port.postMessage({ type: "closed" });
      port.close();
      return;
    }
    // A reader whose services cannot load reports a late startup error; the executor fails
    // only this request and replaces the reader (D952).
    await answer(message).catch(async () => {
      await close();
      port.postMessage({ type: "startup-error" });
      port.close();
    });
  });
  port.postMessage({ type: "ready" });
  // Readers load in the background; a failure surfaces on the first request via answer().
  if (!config.writer) services().catch(() => {});
} catch {
  await close();
  port.postMessage({ type: "startup-error" });
  port.close();
}

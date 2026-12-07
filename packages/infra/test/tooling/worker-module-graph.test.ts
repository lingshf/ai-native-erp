import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BroadcastChannel } from "node:worker_threads";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";
import { MigrationReader } from "../../src/workers/migration-reader.ts";

// FLAKE-12 (D939, D940): threads started by the real executor and migration reader must not
// load the contracts barrel. Each Worker is wrapped by a bootstrap that registers a recording
// hook, keeps the real workerData and options, then imports the real entry.
interface Started {
  entry: string;
  worker: import("node:worker_threads").Worker;
}
const graph = vi.hoisted(() => ({ channel: "erp-module-graph", started: [] as Started[] }));
vi.mock("node:worker_threads", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:worker_threads")>();
  const bootstrap = (entry: string) => `
const { registerHooks } = require("node:module");
const { BroadcastChannel, parentPort, threadId, workerData } = require("node:worker_threads");
const files = new Set();
const importers = new Set();
let atReady = null;
const post = parentPort.postMessage.bind(parentPort);
parentPort.postMessage = (message, ...rest) => {
  if (message?.type === "ready") atReady = [...files];
  return post(message, ...rest);
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    const resolved = nextResolve(specifier, context);
    if (resolved.url.endsWith("/packages/core/src/contracts/index.ts"))
      importers.add(context.parentURL);
    return resolved;
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file:")) files.add(url);
    return nextLoad(url, context);
  },
});
const channel = new BroadcastChannel(${JSON.stringify(graph.channel)});
channel.unref();
channel.onmessage = ({ data }) => {
  if (data !== "dump") return;
  const writer = workerData?.writer === true;
  channel.postMessage({ entry: ${JSON.stringify(entry)}, threadId, writer, files: [...files], atReady, importers: [...importers] });
};
import(${JSON.stringify(entry)});
`;
  class RecordingWorker extends actual.Worker {
    constructor(filename: string | URL, options: import("node:worker_threads").WorkerOptions) {
      const entry = String(filename);
      super(bootstrap(entry), { ...options, eval: true });
      graph.started.push({ entry, worker: this });
    }
  }
  return { ...actual, Worker: RecordingWorker, default: { ...actual, Worker: RecordingWorker } };
});

interface Graph {
  entry: string;
  threadId: number;
  writer: boolean;
  files: string[];
  /** Modules loaded when the thread posted `ready`; null for threads that never post it. */
  atReady: string[] | null;
  importers: string[];
}

let directory: string;
let filename: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-module-graph-"));
  filename = join(directory, "graph.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
});
afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

function repoPath(url: string): string {
  return new URL(url).pathname.replace(/^.*?\/packages\//u, "packages/");
}

function normalize(reply: Graph): Graph {
  return {
    ...reply,
    files: reply.files.map(repoPath),
    atReady: reply.atReady?.map(repoPath) ?? null,
    importers: reply.importers.map(repoPath),
  };
}

// Well inside the 10 s case timeout, so a missing reply fails with a diagnosis instead of hanging.
const DUMP_TIMEOUT_MS = 3_000;

function missingReplies(started: Started[], replies: Graph[]): Error {
  const answered = new Set(replies.map((reply) => reply.threadId));
  const missing = started.filter(({ worker }) => !answered.has(worker.threadId));
  const names = missing.map(
    ({ entry, worker }) => `${repoPath(entry)} (thread ${worker.threadId})`,
  );
  return new Error(`no module-graph reply within ${DUMP_TIMEOUT_MS} ms from: ${names.join(", ")}`);
}

/** Asks the given threads (by default every one started since the last dump) for their modules. */
async function dumpGraphs(started = graph.started.splice(0)): Promise<Graph[]> {
  const channel = new BroadcastChannel(graph.channel);
  const replies: Graph[] = [];
  let timer: NodeJS.Timeout | undefined;
  const done = new Promise<Graph[]>((resolve, reject) => {
    channel.onmessage = (event) => {
      const reply = (event as MessageEvent<Graph | "dump">).data;
      if (reply !== "dump") replies.push(normalize(reply));
      if (replies.length === started.length) resolve(replies);
    };
    timer = setTimeout(() => reject(missingReplies(started, replies)), DUMP_TIMEOUT_MS);
  });
  channel.postMessage("dump");
  try {
    return await done;
  } catch (error) {
    await Promise.all(started.map(({ worker }) => worker.terminate()));
    throw error;
  } finally {
    clearTimeout(timer);
    channel.close();
  }
}

function expectNoBarrel(name: string, entry: string, graphs: Graph[]): Graph {
  expect(graphs.length).toBeGreaterThan(0);
  for (const item of graphs) {
    expect(repoPath(item.entry)).toBe(entry);
    expect(item.files).toContain(entry);
    expect(item.importers).toEqual([]);
    expect(item.files.filter((file) => file.endsWith("/contracts/index.ts"))).toEqual([]);
  }
  const [first] = graphs;
  const zod = first.files.filter((file) => file.includes("/node_modules/zod/")).length;
  console.info(`${name}: ${first.files.length} module files (${zod} from zod)`);
  return first;
}

it("write worker started by the executor does not load the contracts barrel", async () => {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const graphs = await dumpGraphs();
    const writer = graphs.filter((item) => item.writer);
    expect(writer).toHaveLength(1);
    expectNoBarrel("write worker", "packages/infra/src/workers/entry.ts", writer);
    expectNoBarrel("all executor workers", "packages/infra/src/workers/entry.ts", graphs);
  } finally {
    await executor.close();
  }
}, 10_000);

it("migration reader thread does not load the contracts barrel after a real read", async () => {
  const reader = new MigrationReader(filename);
  try {
    await expect(reader.latest()).resolves.toBeDefined();
    const graphs = await dumpGraphs();
    const entry = "packages/infra/src/workers/migration-reader.ts";
    const item = expectNoBarrel("migration reader", entry, graphs);
    // Loaded only through the thread's dynamic import, so a late hook would miss it.
    expect(item.files).toContain("packages/infra/src/storage/reconciliation.ts");
  } finally {
    await reader.close();
  }
}, 10_000);

// FLAKE-14, WORKER-READY-01: every worker posts `ready` before compiling the application graph
// and loads it in the background. The writer verifies the schema first (D930) through the
// storage graph alone, which must not reach the `@erp/core/application` barrel.
const SCHEMA_CHECK = "packages/infra/src/workers/schema-check.ts";
const SERVICES = [
  "packages/infra/src/workers/services.ts",
  "packages/core/src/application/index.ts",
];

function loaded(files: string[] | null) {
  return SERVICES.filter((file) => files?.includes(file));
}

it("every worker posts ready before loading the services module, then loads it", async () => {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const started = [...graph.started];
    const atReady = (await dumpGraphs([...started])).map((item) => ({
      writer: item.writer,
      services: loaded(item.atReady),
      schemaCheck: item.atReady?.includes(SCHEMA_CHECK),
    }));
    expect(atReady.sort((a, b) => Number(b.writer) - Number(a.writer))).toEqual([
      { writer: true, services: [], schemaCheck: true },
      { writer: false, services: [], schemaCheck: false },
      { writer: false, services: [], schemaCheck: false },
    ]);
    await vi.waitFor(
      async () => {
        const graphs = await dumpGraphs([...started]);
        expect(graphs.map((item) => loaded(item.files))).toEqual([SERVICES, SERVICES, SERVICES]);
      },
      { timeout: 5_000, interval: 100 },
    );
    graph.started.length = 0;
    await expect(
      executor.execute("masterData", "companies", [{ limit: 1 }]),
    ).resolves.toBeDefined();
    await expect(executor.execute("masterData", "initialize", [2026])).resolves.toBeUndefined();
  } finally {
    await executor.close();
  }
}, 10_000);

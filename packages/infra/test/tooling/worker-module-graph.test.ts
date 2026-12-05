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
const graph = vi.hoisted(() => ({ channel: "erp-module-graph", started: [] as string[] }));
vi.mock("node:worker_threads", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:worker_threads")>();
  const bootstrap = (entry: string) => `
const { registerHooks } = require("node:module");
const { BroadcastChannel, workerData } = require("node:worker_threads");
const files = new Set();
const importers = new Set();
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
  channel.postMessage({ entry: ${JSON.stringify(entry)}, writer, files: [...files], importers: [...importers] });
};
import(${JSON.stringify(entry)});
`;
  class RecordingWorker extends actual.Worker {
    constructor(filename: string | URL, options: import("node:worker_threads").WorkerOptions) {
      const entry = String(filename);
      graph.started.push(entry);
      super(bootstrap(entry), { ...options, eval: true });
    }
  }
  return { ...actual, Worker: RecordingWorker, default: { ...actual, Worker: RecordingWorker } };
});

interface Graph {
  entry: string;
  writer: boolean;
  files: string[];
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
  return { ...reply, files: reply.files.map(repoPath), importers: reply.importers.map(repoPath) };
}

/** Asks every thread started since the last dump for the modules it has loaded so far. */
async function dumpGraphs(): Promise<Graph[]> {
  const expected = graph.started.splice(0).length;
  const channel = new BroadcastChannel(graph.channel);
  const replies: Graph[] = [];
  const done = new Promise<Graph[]>((resolve) => {
    channel.onmessage = (event) => {
      const reply = (event as MessageEvent<Graph | "dump">).data;
      if (reply !== "dump") replies.push(normalize(reply));
      if (replies.length === expected) resolve(replies);
    };
  });
  channel.postMessage("dump");
  try {
    return await done;
  } finally {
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

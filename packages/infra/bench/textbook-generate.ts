// FAMA-02b (D842), FAMA-09 (D880): one-click teaching-sample generation at the PG-05 public
// boundary (loopback HTTP, full body read and client contract parse), 4 warmups + 24 samples:
// each `POST /api/v1/demo/textbook` creates the next four sandbox companies (FA-1, FA-2, MA-3,
// FA-37; D1304) with every sample posted; p95 ≤ 5,000 ms. Then `GET /api/v1/demo/textbook` with 200 sandbox
// hosts (the generated ones plus empty `TBnn` sandboxes), 4 warmups + 24 samples, p95 ≤ 200 ms.
// Both budgets are recorded (FAMA-09), not a CI gate. No model call.
//   node packages/infra/bench/textbook-generate.ts OUTPUT.json
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import {
  textbookCatalogueSchema,
  textbookGeneratedSchema,
} from "@erp/core/contracts/demo-textbook";
import { fa1ServiceCycle } from "@erp/core/textbook";
import { createApi } from "../src/http/index.ts";
import { createSqliteStorage } from "../src/storage/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";

const warmups = 4;
const samples = 24;
const hostCount = 200;
/** Companies one click creates (FA-37 added the fourth, D1304). */
const perClick = 4;
const path = "/api/v1/demo/textbook";
type Services = ReturnType<SqliteExecutor["services"]>;

const tb = (n: number) => `TB${String(n).padStart(2, "0")}`;

async function sample(work: (iteration: number) => Promise<void>, budgetMs: number) {
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    await work(iteration);
    if (iteration >= warmups) rawMs.push(Number((performance.now() - started).toFixed(2)));
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) => sorted[Math.ceil(samples * fraction) - 1] ?? Number.NaN;
  const p95Ms = at(0.95);
  return { warmups, samples, p50Ms: at(0.5), p95Ms, budgetMs, pass: p95Ms <= budgetMs, rawMs };
}

async function request(base: string, body?: unknown) {
  const response = await fetch(`${base}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json" },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Textbook benchmark HTTP ${response.status}: ${text}`);
  return JSON.parse(text) as unknown;
}

/** One click: the `perClick` new codes must follow the previous click's. */
async function generate(base: string, iteration: number) {
  const parsed = textbookGeneratedSchema.safeParse(await request(base, {}));
  if (!parsed.success) throw new Error("Invalid generate benchmark response contract");
  const codes = parsed.data.companies.map(({ company }) => company.code).join();
  const expected = Array.from({ length: perClick }, (_, index) =>
    tb(iteration * perClick + index + 1),
  ).join();
  if (codes !== expected) throw new Error(`Textbook benchmark created ${codes}, not ${expected}`);
}

async function readCatalogue(base: string) {
  const parsed = textbookCatalogueSchema.safeParse(await request(base));
  if (!parsed.success) throw new Error("Invalid catalogue benchmark response contract");
  if (parsed.data.hosts.length !== hostCount)
    throw new Error(`Catalogue listed ${parsed.data.hosts.length} hosts`);
}

/** Empty sandbox `TBnn` companies after the generated ones, up to `hostCount` in all (setup, not timed). */
async function topUpHosts({ masterData }: Services, generated: number) {
  const { month: _, name, ...settings } = fa1ServiceCycle.company;
  for (let n = generated + 1; n <= hostCount; n++)
    await masterData.createCompany({ ...settings, code: tb(n), name, sandbox: true });
}

export async function textbookGenerateBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-textbook-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    const storage = createSqliteStorage({ filename });
    await storage.migrate().finally(() => storage.close());
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    api = await createApi({ environment: { ERP_PORT: "0" }, allowPortZero: true, ...services });
    const base = await api.listen();
    const post = await sample((iteration) => generate(base, iteration), 5_000);
    await topUpHosts(services, (warmups + samples) * perClick);
    const catalogue = await sample(() => readCatalogue(base), 200);
    return {
      kind: "loopback-http",
      node: process.version,
      platform: process.platform,
      release: release(),
      cpu: cpus()[0]?.model,
      readWorkers: executor.readers,
      generate: { route: `POST ${path}`, companies: perClick, ...post },
      catalogue: { route: `GET ${path}`, hosts: hostCount, ...catalogue },
      note: "Fresh migrated database. Hot loopback HTTP timed from request through full body read and client contract parse (PG-05). Each POST creates four sandbox companies and posts every teaching sample through the production writer worker; the GET then lists 200 sandbox hosts (112 generated, 88 empty). Budgets are recorded, not enforced in CI.",
    };
  } finally {
    try {
      await api?.close();
    } finally {
      await executor?.close();
      await rm(directory, { recursive: true, force: true });
    }
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/textbook-generate.ts OUTPUT.json");
  const result = await textbookGenerateBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const brief = <T extends { rawMs: number[] }>({ rawMs: _, ...rest }: T) => rest;
  const { generate: post, catalogue, ...summary } = result;
  console.log(
    JSON.stringify({ output, ...summary, generate: brief(post), catalogue: brief(catalogue) }),
  );
  if (!post.pass || !catalogue.pass) process.exitCode = 1;
}

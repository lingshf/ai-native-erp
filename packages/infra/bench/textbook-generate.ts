// FAMA-02b (D842), FAMA-09 (D880): one-click teaching-sample generation through the production
// worker dispatch (`textbook.create(host)` then `textbook.postSamples` on the writer for FA-1, FA-2
// and MA-3, as the route calls them), 4 warmups + 24 samples, p95 ≤ 5,000 ms. Each iteration
// creates the next three sandbox companies with every sample posted. Then the catalogue read with
// 200 sandbox hosts (the generated ones plus empty `TBnn` sandboxes), 4 warmups + 24 samples,
// recorded against its 200 ms target without failing the run (FAMA-09 budget). No model call.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { textbookHostOrder } from "@erp/core/application";
import { fa1ServiceCycle } from "@erp/core/textbook";
import { createSqliteStorage } from "../src/storage/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 5000;
const catalogueTargetMs = 200;
const hostCount = 200;
type Services = ReturnType<SqliteExecutor["services"]>;

const tb = (n: number) => `TB${String(n).padStart(2, "0")}`;
const percentile = (sorted: readonly number[], share: number) =>
  sorted[Math.ceil(sorted.length * share) - 1] ?? Number.NaN;

async function measure(work: (iteration: number) => Promise<void>) {
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    await work(iteration);
    if (iteration >= warmups) rawMs.push(performance.now() - started);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  return { p50Ms: percentile(sorted, 0.5), p95Ms: percentile(sorted, 0.95), rawMs };
}

async function generateAll({ textbook }: Services, iteration: number) {
  for (const [index, host] of textbookHostOrder.entries()) {
    const company = await textbook.create(host);
    await textbook.postSamples(company.code);
    if (company.code !== tb(iteration * 3 + index + 1) || !company.sandbox)
      throw new Error(`Textbook benchmark created an unexpected company ${company.code}`);
  }
}

/** Empty sandbox `TBnn` companies after the generated ones, up to `hostCount` in all. */
async function topUpHosts({ masterData }: Services, generated: number) {
  const { month: _, name, ...settings } = fa1ServiceCycle.company;
  for (let n = generated + 1; n <= hostCount; n++)
    await masterData.createCompany({ ...settings, code: tb(n), name, sandbox: true });
}

export async function textbookGenerateBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-textbook-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    const storage = createSqliteStorage({ filename });
    await storage.migrate().finally(() => storage.close());
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    const generate = await measure((iteration) => generateAll(services, iteration));
    if (!(generate.p95Ms <= budgetMs))
      throw new Error(`Textbook generate p95 ${generate.p95Ms}ms > ${budgetMs}ms`);
    await topUpHosts(services, (warmups + samples) * textbookHostOrder.length);
    const catalogue = await measure(async () => {
      const { hosts } = await services.textbook.catalogue();
      if (hosts.length !== hostCount) throw new Error(`Catalogue listed ${hosts.length} hosts`);
    });
    return {
      kind: "production-worker-textbook-generate",
      warmups,
      samples,
      ...generate,
      p95BudgetMs: budgetMs,
      catalogue: { hosts: hostCount, ...catalogue, p95TargetMs: catalogueTargetMs },
      note: "Fresh migrated database; each generate sample creates the next three sandbox companies (FA-1, FA-2, MA-3) and posts every teaching sample through the production writer worker. The catalogue then lists 200 sandbox hosts (84 generated, 116 empty); its target is recorded, not enforced.",
    };
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/textbook-generate.ts OUTPUT.json");
  const result = await textbookGenerateBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { rawMs: _, catalogue, ...summary } = result;
  const { rawMs: __, ...catalogueSummary } = catalogue;
  console.log(JSON.stringify({ output, ...summary, catalogue: catalogueSummary }));
}

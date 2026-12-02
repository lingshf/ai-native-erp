// FAMA-02b (D842): one-click teaching-sample company generation through the production worker
// dispatch (`textbook.create` then `textbook.postSamples` on the writer, as the route calls them), 4 warmups + 24 samples, p95 ≤ 3,000 ms. Each
// iteration creates the next sandbox company TBnn with every sample posted. No model call.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSqliteStorage } from "../src/storage/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 3000;

export async function textbookGenerateBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-textbook-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    const storage = createSqliteStorage({ filename });
    await storage.migrate().finally(() => storage.close());
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const { textbook } = executor.services();
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const company = await textbook.create();
      await textbook.postSamples(company.code);
      const elapsed = performance.now() - started;
      if (company.code !== `TB${String(iteration + 1).padStart(2, "0")}` || !company.sandbox)
        throw new Error(`Textbook benchmark created an unexpected company ${company.code}`);
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    const sorted = [...rawMs].sort((a, b) => a - b);
    const p95Ms = sorted[Math.ceil(samples * 0.95) - 1] ?? Number.NaN;
    if (!(p95Ms <= budgetMs)) throw new Error(`Textbook generate p95 ${p95Ms}ms > ${budgetMs}ms`);
    return {
      kind: "production-worker-textbook-generate",
      warmups,
      samples,
      p50Ms: sorted[Math.ceil(samples * 0.5) - 1],
      p95Ms,
      p95BudgetMs: budgetMs,
      rawMs,
      note: "Fresh migrated database; each sample creates the next sandbox company and posts every teaching sample (save, preview, confirm per step) through the production writer worker.",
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
  const { rawMs: _, ...summary } = result;
  console.log(JSON.stringify({ output, ...summary }));
}

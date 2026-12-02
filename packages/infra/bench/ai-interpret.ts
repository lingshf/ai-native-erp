// AI-04 AC4 (D836, D852): the `statements` interpret context's hot read on the D797 ledger (FX-10a
// fixture plus F4's 100,000 USD AR items), through the production worker dispatch
// (`executorAiReads`' interpret context), 4 warmups + 24 samples, p95 ≤ 1,000 ms. No model call.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 1000;
/** F4's period; post-closing is the widest read (both stages, this month and the one before). */
const input = {
  company: COMPANY,
  month: "2027-01",
  scope: { kind: "statements" as const, stage: "postClosing" as const },
  teaching: true,
  language: "zh" as const,
};

export async function aiInterpretBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const read = executor.services().aiContext.interpret;
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const context = await read(input);
      const elapsed = performance.now() - started;
      if (
        context.scope !== "statements" ||
        context.groups.length === 0 ||
        context.groups.length > 30 ||
        !context.previousMonth
      )
        throw new Error("AI interpret benchmark returned an invalid statements context");
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    const sorted = [...rawMs].sort((a, b) => a - b);
    const p95Ms = sorted[Math.ceil(samples * 0.95) - 1] ?? Number.NaN;
    if (!(p95Ms <= budgetMs))
      throw new Error(`AI interpret context p95 ${p95Ms}ms > ${budgetMs}ms`);
    return {
      kind: "production-worker-ai-interpret-statements-context-read",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      warmups,
      samples,
      p50Ms: sorted[Math.ceil(samples * 0.5) - 1],
      p95Ms,
      p95BudgetMs: budgetMs,
      readWorkers: executor.readers,
      rawMs,
      note: "Independent synthetic ledger; the AI-04 statements context (report-group totals and profit for the month and the month before) read through the production worker. No model call.",
    };
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/ai-interpret.ts OUTPUT.json");
  const result = await aiInterpretBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { rawMs: _, ...summary } = result;
  console.log(JSON.stringify({ output, ...summary }));
}

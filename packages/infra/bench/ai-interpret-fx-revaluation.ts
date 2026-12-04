// AI-12 AC8 (D894): the `fxRevaluation` interpret context of an F4 items run over 100,000 USD AR
// items (the `fx-revaluation-totals-bench.ts` D797 fixture), read through the production worker
// dispatch (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms. Untimed setup confirms
// the items run on D₁ and on D₂ over production HTTP; the D₂ run is read, so its previous run (D₁)
// is found too. No model call.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fxRevaluationPreviewSchema, fxRevaluationReceiptSchema } from "@erp/core/contracts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { closingDays, revaluationLoad, seedFxRevaluation } from "./fx-revaluation-fixture.ts";
import { machine, startProduction } from "./trade-http.ts";

const BUDGET_MS = 1000;
const BASE = `/api/v1/companies/${COMPANY}/fx-revaluations`;
const [FIRST_DAY, SECOND_DAY] = closingDays as [string, string];

/** Previews and confirms the items run on each day in turn; returns the last run's id. */
async function confirmRuns(filename: string, days: readonly string[]) {
  const server = await startProduction(filename);
  try {
    let runId = "";
    for (const revaluationDate of days) {
      const command = { scope: "items", revaluationDate };
      const preview = await server.http(`${BASE}/preview`, fxRevaluationPreviewSchema, command);
      const { fingerprint } = preview.value;
      const receipt = await server.http(BASE, fxRevaluationReceiptSchema, {
        ...command,
        fingerprint,
      });
      assert.ok(receipt.value.runId, `a run was posted on ${revaluationDate}`);
      runId = receipt.value.runId;
    }
    return runId;
  } finally {
    await server.close();
  }
}

async function measureContext(filename: string, runId: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  const input = {
    company: COMPANY,
    month: SECOND_DAY.slice(0, 7),
    scope: { kind: "fxRevaluation" as const, runId },
    teaching: true,
    language: "zh" as const,
  };
  try {
    const read = executor.services().aiContext.interpret;
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const context = await read(input);
      const elapsed = performance.now() - started;
      if (context.scope !== "fxRevaluation") throw new Error("not an fxRevaluation context");
      assert.equal(context.objectCount, revaluationLoad.items, "every seeded item");
      assert.deepEqual(
        context.currencies.map(({ currency, lineCount }) => [currency, lineCount]),
        [["USD", revaluationLoad.items]],
      );
      assert.equal(context.previousRun?.revaluationDate, FIRST_DAY, "the D₁ run before it");
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    return { ...summarize(rawMs), readWorkers: executor.readers };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretFxRevaluationBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-fx-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    const runId = await confirmRuns(filename, [FIRST_DAY, SECOND_DAY]);
    const context = await measureContext(filename, runId);
    return {
      kind: "production-worker-ai-interpret-fx-revaluation-context-read",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items), the items run on D₂",
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-12 fxRevaluation context (run totals, per-currency totals, the previous run) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-fx-revaluation.ts OUTPUT.json");
  const result = await aiInterpretFxRevaluationBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-12 fxRevaluation context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}

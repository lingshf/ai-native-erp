// AI-12 AC8 (D893): the `taxStatement` interpret context on TAX-05's 10,000-detail tax period (the
// `T3a-statement-preview-10000` fixture), read through the production worker dispatch
// (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms. The same run records T3a's
// production HTTP preview p95 for comparison, ungated. No model call.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { COMPANY, generateTaxFixture, taxLoad } from "./tax-fixture.ts";
import { TAX_BASE, ledgerProbe, taxActions } from "./tax-scenarios.ts";
import { measure } from "./tax.ts";
import { machine, startProduction } from "./trade-http.ts";

const BUDGET_MS = 1000;
const load = taxLoad.B;
const input = {
  company: COMPANY,
  month: load.taxPeriod,
  scope: { kind: "taxStatement" as const },
  teaching: true,
  language: "zh" as const,
};

/** T3a as TAX-05 measures it: the 10,000-detail statement preview over production HTTP. */
async function measureT3a(filename: string) {
  const server = await startProduction(filename);
  const probe = ledgerProbe(filename);
  try {
    const actions = taxActions(server, probe);
    const preview = () => actions.previewStatement(load);
    const name = `T3a-statement-preview-${load.details}`;
    const scenario = await measure(name, `${TAX_BASE}/preview`, null, preview, "none: preview");
    return { name, p50Ms: scenario.p50Ms, p95Ms: scenario.p95Ms, rawMs: scenario.rawMs };
  } finally {
    probe.close();
    await server.close();
  }
}

async function measureContext(filename: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const read = executor.services().aiContext.interpret;
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const context = await read(input);
      const elapsed = performance.now() - started;
      if (context.scope !== "taxStatement") throw new Error("not a taxStatement context");
      assert.equal(
        context.groups.reduce((sum, group) => sum + group.detailCount, 0),
        load.details,
        "every detail of the period",
      );
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    return { ...summarize(rawMs), readWorkers: executor.readers };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretTaxBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-tax-bench-"));
  const filename = join(directory, "tax.sqlite");
  try {
    await generateTaxFixture(filename);
    const t3a = await measureT3a(filename);
    const context = await measureContext(filename);
    return {
      kind: "production-worker-ai-interpret-tax-statement-context-read",
      ledger: `TAX-05 fixture, tax period ${load.taxPeriod} (${load.details} details)`,
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      t3aInformational: t3a,
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-12 taxStatement context (the statement preview's read, no journal plan or fingerprint) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/ai-interpret-tax.ts OUTPUT.json");
  const result = await aiInterpretTaxBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms, t3aP95Ms: result.t3aInformational.p95Ms }));
  if (!result.pass) throw new Error(`AI-12 taxStatement context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}

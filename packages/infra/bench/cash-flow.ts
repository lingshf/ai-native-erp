// FAMA-04 (D843, D854): the cash flow statement's hot read on the D797 ledger (FX-10a fixture plus
// F4's 100,000 USD AR items), through the production worker's report dispatch, 4 warmups + 24
// samples, p95 ≤ 1,000 ms. Post-closing is the widest read: both stages' balances plus every voucher
// that touches cash in the month.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 1000;
/** The fixture's cash-heaviest month: 200 vouchers carrying 100,000 cash lines, 233,000 lines in all. */
const month = "2026-12";

export async function cashFlowBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-cash-flow-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const { reports } = executor.services();
    const rawMs: number[] = [];
    let shape: unknown;
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const report = await reports.report(COMPANY, month, "postClosing");
      const elapsed = performance.now() - started;
      if (report.cashFlow.classes.length !== 3 || report.cashFlow.change === 0)
        throw new Error("Cash flow benchmark returned an invalid statement");
      if (iteration === 0)
        shape = {
          ...report.cashFlow,
          unclassified: {
            ...report.cashFlow.unclassified,
            items: report.cashFlow.unclassified.items.length,
          },
        };
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    const sorted = [...rawMs].sort((a, b) => a - b);
    const p95Ms = sorted[Math.ceil(samples * 0.95) - 1] ?? Number.NaN;
    if (!(p95Ms <= budgetMs)) throw new Error(`Cash flow report p95 ${p95Ms}ms > ${budgetMs}ms`);
    return {
      kind: "production-worker-cash-flow-report-read",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      warmups,
      samples,
      p50Ms: sorted[Math.ceil(samples * 0.5) - 1],
      p95Ms,
      p95BudgetMs: budgetMs,
      readWorkers: executor.readers,
      rawMs,
      cashFlow: shape,
      note: "Independent synthetic ledger; the post-closing report with its cash flow statement (per-voucher classification of every voucher touching cash in the month) read through the production worker.",
    };
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/cash-flow.ts OUTPUT.json");
  const result = await cashFlowBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { rawMs: _, ...summary } = result;
  console.log(JSON.stringify({ output, ...summary }));
}

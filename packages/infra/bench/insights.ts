// AI-05 (D839): hot-read p95 of the home "needs attention" list and of one item's AI interpret
// context on the D797 ledger (FX-10a fixture plus F4's 100,000 USD AR open items), both through the
// production worker dispatch, 4 warmups + 24 samples each, p95 ≤ 2,000 ms (the trade report's own
// projection floor at this scale; a balance cache to reach 1 s is a backlog item). No model call.
//   node packages/infra/bench/insights.ts OUTPUT.json
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 2000;
/** F4's period, where the 100,000 USD items are open. */
const month = "2027-01";

async function sample<T>(read: () => Promise<T>, check: (value: T) => void) {
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const value = await read();
    const elapsed = performance.now() - started;
    check(value);
    if (iteration >= warmups) rawMs.push(Number(elapsed.toFixed(2)));
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) => sorted[Math.ceil(samples * fraction) - 1] ?? Number.NaN;
  return { warmups, samples, p50Ms: at(0.5), p95Ms: at(0.95), p95BudgetMs: budgetMs, rawMs };
}

export async function insightsBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-insights-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    const query = { company: COMPANY, month };
    const first = await services.insights.read(query);
    const item = first.items[0];
    if (!item) throw new Error("Insights benchmark found no item on the D797 ledger");
    const list = await sample(
      () => services.insights.read(query),
      (value) => {
        if (value.month !== month || value.items.length !== first.items.length)
          throw new Error("Insights benchmark returned a different list");
      },
    );
    const scope = {
      kind: "insight" as const,
      category: item.category,
      ...(item.currency && { currency: item.currency }),
    };
    const context = await sample(
      () => services.aiContext.interpret({ ...query, scope, teaching: true, language: "zh" }),
      (value) => {
        if (value.scope !== "insight" || value.count !== item.count)
          throw new Error("Insights benchmark returned an invalid insight context");
      },
    );
    for (const [name, result] of [
      ["list", list],
      ["context", context],
    ] as const)
      if (!(result.p95Ms <= budgetMs))
        throw new Error(
          `Insights ${name} p95 ${result.p95Ms}ms > ${budgetMs}ms (p50 ${result.p50Ms}ms; raw ${result.rawMs.join(", ")})`,
        );
    return {
      kind: "production-worker-insights-read",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      month,
      items: first.items.map(({ category, count, amount, currency }) => ({
        category,
        count,
        amount,
        currency,
      })),
      readWorkers: executor.readers,
      list,
      context: { scope, ...context },
      note: "Independent synthetic ledger; GET /api/v1/insights' service read and the insight interpret context of its first item, through the production worker. No model call.",
    };
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/insights.ts OUTPUT.json");
  const result = await insightsBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { list, context, ...summary } = result;
  const brief = ({ rawMs: _, ...rest }: typeof list) => rest;
  console.log(JSON.stringify({ output, ...summary, list: brief(list), context: brief(context) }));
}

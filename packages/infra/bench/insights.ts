// AI-05 (D839, D860): hot-read p95 on the D797 ledger (FX-10a fixture plus F4's 100,000 USD AR open
// items), 4 warmups + 24 samples each, p95 ≤ 2,000 ms (the trade report's own projection floor at
// this scale; a balance cache to reach 1 s is a backlog item). Gates: the list at the PG-05 public
// boundary (loopback HTTP GET /api/v1/insights through full body read and client contract parse)
// and one item's AI interpret context through the production worker (no model call). The list's
// worker read is kept as diagnostic evidence.
//   node packages/infra/bench/insights.ts OUTPUT.json
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { insightsSchema, type InsightsDto } from "@erp/core/contracts/insights";
import { createApi } from "../src/http/index.ts";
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

async function readOverHttp(base: string): Promise<InsightsDto> {
  const query = new URLSearchParams({ company: COMPANY, month });
  const response = await fetch(`${base}/api/v1/insights?${query}`);
  if (!response.ok) throw new Error(`Insights benchmark HTTP ${response.status}`);
  const parsed = insightsSchema.safeParse(JSON.parse(await response.text()));
  if (!parsed.success) throw new Error("Invalid insights benchmark response contract");
  return parsed.data;
}

function assertBudgets(results: Record<string, { p50Ms: number; p95Ms: number; rawMs: number[] }>) {
  for (const [name, result] of Object.entries(results))
    if (!(result.p95Ms <= budgetMs))
      throw new Error(
        `Insights ${name} p95 ${result.p95Ms}ms > ${budgetMs}ms (p50 ${result.p50Ms}ms; raw ${result.rawMs.join(", ")})`,
      );
}

export async function insightsBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-insights-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    const query = { company: COMPANY, month };
    const first = await services.insights.read(query);
    const item = first.items[0];
    if (!item) throw new Error("Insights benchmark found no item on the D797 ledger");
    const sameList = (value: { month: string | null; items: readonly unknown[] }) => {
      if (value.month !== month || value.items.length !== first.items.length)
        throw new Error("Insights benchmark returned a different list");
    };
    const diagnosticWorkerList = await sample(() => services.insights.read(query), sameList);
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
    api = await createApi({ environment: { ERP_PORT: "0" }, allowPortZero: true, ...services });
    const base = await api.listen();
    const list = await sample(() => readOverHttp(base), sameList);
    assertBudgets({ "list (HTTP)": list, "context (worker)": context });
    return {
      kind: "loopback-http-list-and-worker-context",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      month,
      items: first.items.map(({ category, count, amount, currency }) => ({
        category,
        count,
        amount,
        currency,
      })),
      readWorkers: executor.readers,
      list: { route: "/api/v1/insights", ...list },
      context: { scope, ...context },
      diagnosticWorkerList,
      note: "Independent synthetic ledger. Gates: list = hot loopback HTTP GET /api/v1/insights timed from request through full body read and client insightsSchema parse (PG-05); context = the first item's insight interpret context through the production worker, no model call. diagnosticWorkerList is the list's service read through the worker only, without the route, serialization or client parse.",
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
  if (!output) throw new Error("Usage: node packages/infra/bench/insights.ts OUTPUT.json");
  const result = await insightsBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { list, context, diagnosticWorkerList, ...summary } = result;
  const brief = <T extends { rawMs: number[] }>({ rawMs: _, ...rest }: T) => rest;
  console.log(
    JSON.stringify({
      output,
      ...summary,
      list: brief(list),
      context: brief(context),
      diagnosticWorkerList: brief(diagnosticWorkerList),
    }),
  );
}

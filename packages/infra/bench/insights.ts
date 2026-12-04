// AI-05 (D839, D860): hot-read p95 on the D797 ledger (FX-10a fixture plus F4's 100,000 USD AR open
// items), 4 warmups + 24 samples each, p95 ≤ 2,000 ms (kept by D874 after PERF-AGE's month-end balance cache;
// the remaining full scan and grouping is PERF-AGE-2). Gates: the list at the PG-05 public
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
import { assertHotBudgets, briefSample, hotSample } from "./hot-sample.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const budgetMs = 2000;
/** F4's period, where the 100,000 USD items are open. */
const month = "2027-01";

async function readOverHttp(base: string): Promise<InsightsDto> {
  const query = new URLSearchParams({ company: COMPANY, month });
  const response = await fetch(`${base}/api/v1/insights?${query}`);
  if (!response.ok) throw new Error(`Insights benchmark HTTP ${response.status}`);
  const parsed = insightsSchema.safeParse(JSON.parse(await response.text()));
  if (!parsed.success) throw new Error("Invalid insights benchmark response contract");
  return parsed.data;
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
    const diagnosticWorkerList = await hotSample(
      budgetMs,
      () => services.insights.read(query),
      sameList,
    );
    const scope = {
      kind: "insight" as const,
      category: item.category,
      ...(item.currency && { currency: item.currency }),
    };
    const context = await hotSample(
      budgetMs,
      () => services.aiContext.interpret({ ...query, scope, teaching: true, language: "zh" }),
      (value) => {
        if (value.scope !== "insight" || value.count !== item.count)
          throw new Error("Insights benchmark returned an invalid insight context");
      },
    );
    api = await createApi({ environment: { ERP_PORT: "0" }, allowPortZero: true, ...services });
    const base = await api.listen();
    const list = await hotSample(budgetMs, () => readOverHttp(base), sameList);
    assertHotBudgets("Insights", { "list (HTTP)": list, "context (worker)": context });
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
  console.log(
    JSON.stringify({
      output,
      ...summary,
      list: briefSample(list),
      context: briefSample(context),
      diagnosticWorkerList: briefSample(diagnosticWorkerList),
    }),
  );
}

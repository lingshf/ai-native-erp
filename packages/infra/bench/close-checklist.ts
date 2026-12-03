// AI-09 AC8 (D867): hot-read p95 on the D797 ledger (FX-10a fixture plus F4's 100,000 USD AR open
// items), 4 warmups + 24 samples each, p95 ≤ 1,000 ms. Gates: the checklist at the PG-05 public
// boundary (loopback HTTP GET /api/v1/periods/close-checklist through full body read and client
// contract parse) and the `close` interpret context through the production worker (no model call).
// Both read the same `closeState` as the close preview.
//   node packages/infra/bench/close-checklist.ts OUTPUT.json
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type CloseChecklistDto, closeChecklistSchema } from "@erp/core/contracts/close-checklist";
import { createApi } from "../src/http/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { assertHotBudgets, briefSample, hotSample } from "./hot-sample.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const budgetMs = 1000;
/** F4's period, where the 100,000 USD items are open. */
const month = "2027-01";

async function readOverHttp(base: string): Promise<CloseChecklistDto> {
  const query = new URLSearchParams({ company: COMPANY, month });
  const response = await fetch(`${base}/api/v1/periods/close-checklist?${query}`);
  if (!response.ok) throw new Error(`Close checklist benchmark HTTP ${response.status}`);
  const parsed = closeChecklistSchema.safeParse(JSON.parse(await response.text()));
  if (!parsed.success) throw new Error("Invalid close checklist benchmark response contract");
  return parsed.data;
}

export async function closeChecklistBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-close-checklist-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    const query = { company: COMPANY, month };
    const first = await services.closing.checklist(query);
    const keys = first.items.map((item) => item.key).join();
    const sameList = (value: CloseChecklistDto) => {
      if (value.month !== month || value.items.map((item) => item.key).join() !== keys)
        throw new Error("Close checklist benchmark returned a different list");
    };
    const scope = { kind: "close" as const };
    const context = await hotSample(
      budgetMs,
      () => services.aiContext.interpret({ ...query, scope, teaching: true, language: "zh" }),
      (value) => {
        if (value.scope !== "close" || value.checklist.length !== first.items.length)
          throw new Error("Close checklist benchmark returned an invalid close context");
      },
    );
    api = await createApi({ environment: { ERP_PORT: "0" }, allowPortZero: true, ...services });
    const base = await api.listen();
    const list = await hotSample(budgetMs, () => readOverHttp(base), sameList);
    assertHotBudgets("Close checklist", { "checklist (HTTP)": list, "context (worker)": context });
    return {
      kind: "loopback-http-checklist-and-worker-close-context",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      month,
      items: first.items.map(({ key, count }) => ({ key, count })),
      readWorkers: executor.readers,
      list: { route: "/api/v1/periods/close-checklist", ...list },
      context: { scope, ...context },
      note: "Independent synthetic ledger. Gates: list = hot loopback HTTP GET /api/v1/periods/close-checklist timed from request through full body read and client closeChecklistSchema parse (PG-05); context = the close interpret context through the production worker, no model call.",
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
  if (!output) throw new Error("Usage: node packages/infra/bench/close-checklist.ts OUTPUT.json");
  const result = await closeChecklistBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { list, context, ...summary } = result;
  console.log(
    JSON.stringify({ output, ...summary, list: briefSample(list), context: briefSample(context) }),
  );
}

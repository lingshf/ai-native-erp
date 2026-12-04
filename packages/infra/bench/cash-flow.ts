// FAMA-04 (D843, D854): the cash flow statement's hot read on the D797 ledger (FX-10a fixture plus
// F4's 100,000 USD AR items), 4 warmups + 24 samples. The gate (PG-05) is the loopback HTTP read of
// `/api/v1/reports/cash-flow`: request, full response read and client contract parse, p95 ≤ 1,000 ms.
// The production worker read is kept as diagnostic evidence. Post-closing is the widest read: both
// stages' balances plus every voucher that touches cash in the month.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reportSchema, type ReportDto } from "@erp/core/contracts";
import { createApi } from "../src/http/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const warmups = 4;
const samples = 24;
const budgetMs = 1000;
/** The fixture's cash-heaviest month: 200 vouchers carrying 100,000 cash lines, 233,000 lines in all. */
const month = "2026-12";
const stage = "postClosing";

type CashFlow = ReportDto["cashFlow"];

function assertStatement(cashFlow: CashFlow) {
  if (cashFlow.classes.length !== 3 || cashFlow.change === 0)
    throw new Error("Cash flow benchmark returned an invalid statement");
  // FAMA-11 (D902): post-closing reconciles on the adjusted basis; the two methods differ only by
  // the unclassified vouchers.
  const { indirect, unclassified } = cashFlow;
  if (
    indirect.basisStage !== "adjusted" ||
    indirect.operating - indirect.directOperating !== indirect.difference
  )
    throw new Error("Cash flow benchmark returned an invalid indirect method");
  if (unclassified.count === 0 && indirect.difference !== 0)
    throw new Error("Cash flow benchmark's indirect method differs with nothing unclassified");
}

/** Times `read` over warmups + samples and returns the sorted percentiles and the first result. */
async function sample(read: () => Promise<CashFlow>) {
  const rawMs: number[] = [];
  let first: CashFlow | undefined;
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const cashFlow = await read();
    const elapsed = performance.now() - started;
    assertStatement(cashFlow);
    first ??= cashFlow;
    if (iteration >= warmups) rawMs.push(elapsed);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const percentile = (fraction: number) => sorted[Math.ceil(samples * fraction) - 1] ?? Number.NaN;
  if (!first) throw new Error("Cash flow benchmark took no samples");
  return { p50Ms: percentile(0.5), p95Ms: percentile(0.95), rawMs, first };
}

async function readOverHttp(base: string): Promise<CashFlow> {
  const query = new URLSearchParams({ company: COMPANY, month, stage });
  const response = await fetch(`${base}/api/v1/reports/cash-flow?${query}`);
  if (!response.ok) throw new Error(`Cash flow benchmark HTTP ${response.status}`);
  const parsed = reportSchema.safeParse(JSON.parse(await response.text()));
  if (!parsed.success) throw new Error("Invalid cash flow benchmark response contract");
  return parsed.data.cashFlow;
}

function summarize(cashFlow: CashFlow) {
  const unclassified = {
    ...cashFlow.unclassified,
    items: cashFlow.unclassified.items.length,
  };
  return { ...cashFlow, unclassified };
}

export async function cashFlowBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-cash-flow-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const services = executor.services();
    const worker = await sample(
      async () => (await services.reports.report(COMPANY, month, stage)).cashFlow,
    );
    api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      ...services,
    });
    const base = await api.listen();
    const http = await sample(() => readOverHttp(base));
    if (!(http.p95Ms <= budgetMs))
      throw new Error(`Cash flow HTTP p95 ${http.p95Ms}ms > ${budgetMs}ms`);
    const { first, ...httpTimes } = http;
    const { first: _, ...workerTimes } = worker;
    return {
      kind: "loopback-http-with-client-contract-parse",
      route: "/api/v1/reports/cash-flow",
      month,
      stage,
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      warmups,
      samples,
      p50Ms: http.p50Ms,
      p95Ms: http.p95Ms,
      p95BudgetMs: budgetMs,
      readWorkers: executor.readers,
      http: httpTimes,
      diagnosticWorker: workerTimes,
      cashFlow: summarize(first),
      note: "Independent synthetic ledger. Gate: hot loopback HTTP read of the post-closing cash flow statement, timed from request through full body read and client reportSchema parse (PG-05). diagnosticWorker is the same read through the production worker only, without the route's schema parse, serialization or client parse.",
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
  if (!output) throw new Error("Usage: node packages/infra/bench/cash-flow.ts OUTPUT.json");
  const result = await cashFlowBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { http, diagnosticWorker, ...summary } = result;
  console.log(
    JSON.stringify({
      output,
      ...summary,
      http: { p50Ms: http.p50Ms, p95Ms: http.p95Ms },
      diagnosticWorker: {
        p50Ms: diagnosticWorker.p50Ms,
        p95Ms: diagnosticWorker.p95Ms,
      },
    }),
  );
}

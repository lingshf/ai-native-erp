// AI-17 AC11 (D1012): the `tradeQuote` interpret context of one 100-line sales quote, read through
// the production worker dispatch (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms.
// The quote is saved on the QUO-01 trade template with prices including tax, valid until the end
// of 2099 so it stays open on any business day. No model call.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JournalService, TradeDocumentService, TradeQuoteService } from "@erp/core/application";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { orderLine, seedTradeTemplate } from "../test/support/trade-ledger.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const COMPANY = "DEFAULT";
const QUOTE = "QWIDE";
const LINES = 100;

async function saveWideQuote(filename: string) {
  const store = createMasterDataStore({ filename });
  try {
    const orders = new TradeDocumentService(
      store,
      new JournalService(store, journalTools),
      journalTools,
    );
    await new TradeQuoteService(store, orders, journalTools).createQuote({
      company: COMPANY,
      quoteId: QUOTE,
      party: "C1",
      currency: "CNY",
      quoteDate: "2026-03-01",
      validUntil: "2099-12-31",
      priceIncludesTax: true,
      rounding: "line",
      lines: Array.from({ length: LINES }, (_line, at) => ({
        ...orderLine(`L${at + 1}`, String(at + 1), "99.99"),
        product: "CONSULT",
      })),
    });
  } finally {
    await store.close();
  }
}

async function measureContext(filename: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  const input = {
    company: COMPANY,
    month: "2026-03",
    scope: { kind: "tradeQuote" as const, quoteId: QUOTE },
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
      if (context.scope !== "tradeQuote") throw new Error("not a tradeQuote context");
      assert.equal(context.status, "open", "valid until 2099");
      assert.equal(context.lineCount, LINES, "every line counted");
      assert.equal(context.lines.length, 10, "the first 10 lines");
      assert.equal(context.omittedLines, LINES - 10, "the rest of the lines");
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    return { ...summarize(rawMs), readWorkers: executor.readers };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretTradeQuoteBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-quote-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await seedTradeTemplate(filename);
    await saveWideQuote(filename);
    const context = await measureContext(filename);
    return {
      kind: "production-worker-ai-interpret-trade-quote-context-read",
      ledger: `QUO-01 trade template plus one sales quote of ${LINES} lines`,
      warmups,
      samples,
      machine: machine(),
      context: { ...context, p95BudgetMs: BUDGET_MS },
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-17 tradeQuote context (status on the business day, days to expiry, totals of all lines, first 10 lines) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/ai-interpret-trade-quote.ts OUTPUT.json");
  const result = await aiInterpretTradeQuoteBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-17 tradeQuote context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}

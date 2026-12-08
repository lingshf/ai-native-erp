// AI-20 AC11 (D1032): the `tradeQuoteList` interpret context on 10,000 quotes, read through the
// production worker dispatch (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤ 1,000 ms.
// No model call. Standalone evidence (not part of the PR fast suite):
//   node packages/infra/bench/ai-interpret-trade-quote-list.ts OUTPUT.json
// Fixture: trade-quote-list-fixture.ts. Before any timing the context must equal the constants
// computed here from the fixture rules and the task brief's table, and cover every status and the
// AI marks. The worker reads the system clock, so every sample asserts the business day lies in
// the range on which no fixture quote's status changes.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import type { TradeQuoteListContext } from "@erp/core/application";
import { minorDecimal } from "@erp/core/domain";
import { tradeQuoteListSummaryStatement } from "../src/storage/trade-quote-list-summary.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { lineCount, quotes, seed, stableDays, statusOf } from "./trade-quote-list-fixture.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const request = {
  company: "DEFAULT",
  month: "2026-03",
  scope: { kind: "tradeQuoteList" as const },
  teaching: true,
  language: "zh" as const,
};

/** The task brief's table (AI-20 "性能考虑"), written out by hand. */
const briefGroup = {
  currency: "CNY",
  quoteCount: 10_000,
  aiFilledCount: 5_000,
  lineCount: 105_000,
  net: "10500000.00",
  tax: "1365000.00",
  gross: "11865000.00",
  openCount: 3_334,
  openGross: "3955791.00",
  expiredCount: 3_333,
  expiredGross: "3954209.00",
  convertedCount: 3_333,
  convertedGross: "3955000.00",
};

/** The single CNY group the fixture rules give, built without the code under test. */
function ruleGroup() {
  const counts = { open: 0, expired: 0, converted: 0 };
  const gross = { open: 0n, expired: 0n, converted: 0n };
  let lines = 0;
  for (let n = 1; n <= quotes; n++) {
    const status = statusOf(n);
    counts[status] += 1;
    gross[status] += 11_300n * BigInt(lineCount(n));
    lines += lineCount(n);
  }
  const decimal = (minor: bigint) => minorDecimal(minor, 2);
  return {
    currency: "CNY",
    quoteCount: quotes,
    aiFilledCount: quotes / 2,
    lineCount: lines,
    net: decimal(10_000n * BigInt(lines)),
    tax: decimal(1_300n * BigInt(lines)),
    gross: decimal(11_300n * BigInt(lines)),
    openCount: counts.open,
    openGross: decimal(gross.open),
    expiredCount: counts.expired,
    expiredGross: decimal(gross.expired),
    convertedCount: counts.converted,
    convertedGross: decimal(gross.converted),
  };
}

const expectedOn = (businessDay: string): TradeQuoteListContext => ({
  scope: "tradeQuoteList",
  teaching: true,
  language: "zh",
  businessDay,
  quoteCount: quotes,
  groups: [briefGroup],
});

/** The read's context, held to the constants on a business day where no status changes. */
function checkContext(context: unknown) {
  const { businessDay } = context as TradeQuoteListContext;
  assert.ok(
    businessDay >= stableDays.from && businessDay <= stableDays.to,
    `business day ${businessDay} outside ${stableDays.from}..${stableDays.to}`,
  );
  assert.deepEqual(context, expectedOn(businessDay));
}

/** The brief's table equals the rules, and covers every status and the AI marks. */
function checkConstants() {
  assert.deepEqual(ruleGroup(), briefGroup);
  for (const key of ["openCount", "expiredCount", "convertedCount"] as const)
    assert.ok(briefGroup[key] > 0, key);
}

/** AC4's plan: quotes by primary key for the company, conversions and lines by full key. */
function checkPlan(filename: string) {
  const db = new Database(filename, { readonly: true });
  try {
    const statement = tradeQuoteListSummaryStatement("DEFAULT", stableDays.from);
    const plan = db
      .prepare(`EXPLAIN QUERY PLAN ${statement.sql}`)
      .all(...statement.values)
      .map((row) => (row as { detail: string }).detail);
    const searches = plan.filter((line) => line.startsWith("SEARCH"));
    const text = plan.join(" | ");
    assert.equal(searches[0], "SEARCH q USING PRIMARY KEY (company_id=? AND quote_id>?)", text);
    for (const table of ["c", "l"])
      assert.ok(
        searches.some((line) =>
          line.startsWith(`SEARCH ${table} USING PRIMARY KEY (company_id=? AND quote_id=?)`),
        ),
        text,
      );
    assert.ok(!plan.some((line) => /^SCAN (q|c|l)\b/.test(line)), text);
    return plan;
  } finally {
    db.close();
  }
}

async function measureContext(filename: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const read = executor.services().aiContext.interpret;
    const rawMs: number[] = [];
    for (let iteration = 0; iteration < warmups + samples; iteration++) {
      const started = performance.now();
      const context = await read(request);
      const elapsed = performance.now() - started;
      checkContext(context);
      if (iteration >= warmups) rawMs.push(elapsed);
    }
    const series = summarize(rawMs);
    return { readWorkers: executor.readers, ...series, p95BudgetMs: BUDGET_MS };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretTradeQuoteListBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-quote-list-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    const { lines } = await seed(filename);
    checkConstants();
    const plan = checkPlan(filename);
    const context = await measureContext(filename);
    return {
      kind: "production-worker-ai-interpret-trade-quote-list-context-read",
      ledger: `AI-20 quote list fixture of ${quotes} quotes and ${lines} lines`,
      warmups,
      samples,
      machine: machine(),
      plan,
      context,
      pass: context.p95Ms <= BUDGET_MS,
      note: "The AI-20 tradeQuoteList context (one summary statement, per-currency groups) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error(
      "Usage: node packages/infra/bench/ai-interpret-trade-quote-list.ts OUTPUT.json",
    );
  const result = await aiInterpretTradeQuoteListBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const { p50Ms, p95Ms } = result.context;
  console.log(JSON.stringify({ output, p50Ms, p95Ms }));
  if (!result.pass) throw new Error(`AI-20 tradeQuoteList context p95 ${p95Ms}ms > ${BUDGET_MS}ms`);
}

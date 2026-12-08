// AI-18 AC11 (D1021): the `tradeInvoiceList` interpret context on 10,000 invoices, four filters,
// read through the production worker dispatch (`aiContext.interpret`), 4 warmups + 24 samples,
// p95 ≤ 1,000 ms each. No model call. Standalone evidence (not part of the PR fast suite):
//   node packages/infra/bench/ai-interpret-trade-invoice-list.ts OUTPUT.json
// Fixture: TINV-05's rows (seedInvoiceList; n = 1..10,000, odd AP / even AR, P01 when n % 100 = 0,
// 2025-12-15 for n ≤ 50, else 2026-01-01 + ((n − 51) % 334) days; even sequences AI-labelled as in
// TINV-05), plus one open item each (trade-invoice-open-items-fixture): s = (⌊n/2⌋ + ⌊n/100⌋) mod 4
// is settled / open in full / open with ⌊gross/2⌋ left / cancelled; due 30 days after the date.
// The constants and the coverage are asserted at the fixed business day 2026-12-15 through the
// same core read with a fixed clock; the production worker reads the system clock (it has no clock
// to inject), so every timed sample is also checked against the constants of the business day it
// reports, computed independently by the same rules.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { type CostingPostingScope, readInterpretContext } from "@erp/core/application";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { tradeInvoiceListSummaryStatement } from "../src/storage/trade-invoice-list-summary.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { seedInvoiceList } from "../test/support/trade-invoice-list-fixture.ts";
import { seedInvoiceOpenItems } from "../test/support/trade-invoice-open-items-fixture.ts";
import { labelHalf } from "./ai-origin-seed.ts";
import {
  buckets,
  dateOf,
  dueOf,
  expectedContext,
  INVOICES,
  parties,
  partyOf,
  request,
  scenarios,
  sideOf,
  stateOf,
} from "./ai-interpret-trade-invoice-list-model.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;
const BENCH_NOW = "2026-12-15T12:00:00.000Z";
const BENCH_DAY = "2026-12-15";

async function seed(filename: string) {
  const ids = Array.from({ length: INVOICES }, (_, index) => index + 1);
  const rows = ids.map((n) => ({
    sequence: n,
    side: sideOf(n),
    party: partyOf(n),
    accountingDate: dateOf(n),
  }));
  assert.equal(await seedInvoiceList(filename, parties, rows), INVOICES);
  const items = rows.map((row) => ({
    ...row,
    dueDate: dueOf(row.sequence),
    ...stateOf(row.sequence),
  }));
  assert.equal(seedInvoiceOpenItems(filename, items), INVOICES);
  const db = new Database(filename);
  try {
    assert.equal(labelHalf(db, "tradeInvoice"), INVOICES / 2);
  } finally {
    db.close();
  }
}

/** Constants at the fixed day, the unfiltered coverage, then each scenario's query plan. */
async function checkFixedDay(filename: string) {
  const store = createMasterDataStore({ filename, readonly: true });
  const clock = { now: () => BENCH_NOW };
  try {
    for (const { name, filter } of scenarios) {
      const context = await store.read((repo: CostingPostingScope) =>
        readInterpretContext(repo, request(filter), clock),
      );
      assert.deepEqual(context, expectedContext(BENCH_DAY, filter), name);
    }
    const all = expectedContext(BENCH_DAY, {});
    assert.deepEqual(
      all.groups.map((group) => group.side),
      ["AP", "AR"],
    );
    for (const group of all.groups) {
      for (const key of ["openCount", "settledCount", "cancelledCount"] as const)
        assert.ok(group[key] > 0, `${group.side} ${key}`);
      for (const bucket of buckets) assert.ok(Number(group[bucket]) > 0, `${group.side} ${bucket}`);
    }
  } finally {
    await store.close();
  }
  const db = new Database(filename, { readonly: true });
  try {
    return scenarios.map(({ name, filter }) => {
      const statement = tradeInvoiceListSummaryStatement("DEFAULT", filter, BENCH_DAY);
      const detail = db
        .prepare(`EXPLAIN QUERY PLAN ${statement.sql}`)
        .all(...statement.values)
        .map((row) => (row as { detail: string }).detail);
      const index = filter.party ? "trade_documents_party" : "trade_documents_company";
      assert.ok(
        detail.some((line) => line.startsWith(`SEARCH trade_documents USING INDEX ${index} `)),
        name,
      );
      assert.ok(
        detail.some((line) =>
          /^SEARCH o USING PRIMARY KEY \(company_id=\? AND item_id=\?\)$/.test(line),
        ),
        name,
      );
      assert.ok(!detail.some((line) => /^SCAN /.test(line)), name);
      return { scenario: name, plan: detail };
    });
  } finally {
    db.close();
  }
}

async function measureScenarios(filename: string) {
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const read = executor.services().aiContext.interpret;
    const results = [];
    for (const { name, filter } of scenarios) {
      const rawMs: number[] = [];
      for (let iteration = 0; iteration < warmups + samples; iteration++) {
        const started = performance.now();
        const context = await read(request(filter));
        const elapsed = performance.now() - started;
        if (context.scope !== "tradeInvoiceList") throw new Error("not a tradeInvoiceList context");
        assert.deepEqual(context, expectedContext(context.businessDay, filter), name);
        if (iteration >= warmups) rawMs.push(elapsed);
      }
      const series = summarize(rawMs);
      results.push({
        scenario: name,
        ...series,
        p95BudgetMs: BUDGET_MS,
        pass: series.p95Ms <= BUDGET_MS,
      });
    }
    return { readWorkers: executor.readers, scenarios: results };
  } finally {
    await executor.close();
  }
}

export async function aiInterpretTradeInvoiceListBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-invoice-list-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await seed(filename);
    const plans = await checkFixedDay(filename);
    const context = await measureScenarios(filename);
    return {
      kind: "production-worker-ai-interpret-trade-invoice-list-context-read",
      ledger: `TINV-05 invoice-list fixture of ${INVOICES} invoices plus one open item each`,
      warmups,
      samples,
      machine: machine(),
      fixedBusinessDay: BENCH_DAY,
      plans,
      context,
      pass: context.scenarios.every((scenario) => scenario.pass),
      note: "The AI-18 tradeInvoiceList context (one summary statement, side × currency groups) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error(
      "Usage: node packages/infra/bench/ai-interpret-trade-invoice-list.ts OUTPUT.json",
    );
  const result = await aiInterpretTradeInvoiceListBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const summary = result.context.scenarios.map(({ scenario, p50Ms, p95Ms }) => ({
    scenario,
    p50Ms,
    p95Ms,
  }));
  console.log(JSON.stringify({ output, summary }));
  if (!result.pass) throw new Error(`AI-18 tradeInvoiceList context p95 > ${BUDGET_MS}ms`);
}

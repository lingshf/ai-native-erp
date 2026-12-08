// AI-19 AC11 (D1026): the `tradeOrderList` interpret context on 10,000 orders, five filters, read
// through the production worker dispatch (`aiContext.interpret`), 4 warmups + 24 samples, p95 ≤
// 1,000 ms each. No model call. Standalone evidence (not part of the PR fast suite):
//   node packages/infra/bench/ai-interpret-trade-order-list.ts OUTPUT.json
// Fixture: the TORD list bench's own (trade-order-list-fixture.ts, rules unchanged). Before any
// timing each scenario's context must equal the constants the model computes from those rules,
// the unfiltered one must also equal the task brief's table, and every status and the AI marks
// must be covered. The status never depends on the day, so the worker's system clock is unused.
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { type CostingPostingScope, readInterpretContext } from "@erp/core/application";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { tradeOrderListSummaryStatement } from "../src/storage/trade-order-list-summary.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import {
  briefUnfilteredGroups,
  expectedContext,
  request,
  scenarios,
} from "./ai-interpret-trade-order-list-model.ts";
import { samples, summarize, warmups } from "./ai-interpret-trade-reads.ts";
import { orders, seed } from "./trade-order-list-fixture.ts";
import { machine } from "./trade-http.ts";

const BUDGET_MS = 1000;

/** Every scenario's constants, the brief's unfiltered table and the fixture's coverage. */
async function checkConstants(filename: string) {
  const store = createMasterDataStore({ filename, readonly: true });
  try {
    for (const { name, filter } of scenarios) {
      const context = await store.read((repo: CostingPostingScope) =>
        readInterpretContext(repo, request(filter)),
      );
      assert.deepEqual(context, expectedContext(filter), name);
    }
  } finally {
    await store.close();
  }
  const all = expectedContext({});
  assert.deepEqual(all.groups, briefUnfilteredGroups);
  for (const group of all.groups)
    for (const key of ["noneCount", "partialCount", "fullCount"] as const)
      assert.ok(group[key] > 0, `${group.side} ${key}`);
  const [ap, ar] = all.groups;
  assert.equal((ap?.aiFilledCount ?? 0) + (ar?.aiFilledCount ?? 0), orders / 2);
  assert.equal(ap?.aiFilledCount, 0);
  assert.equal(ar?.aiFilledCount, ar?.orderCount);
}

/** Each scenario's query plan: the design's index drives it and every line is read by key. */
function checkPlans(filename: string) {
  const db = new Database(filename, { readonly: true });
  try {
    return scenarios.map(({ name, filter, index }) => {
      const statement = tradeOrderListSummaryStatement("DEFAULT", filter);
      const plan = db
        .prepare(`EXPLAIN QUERY PLAN ${statement.sql}`)
        .all(...statement.values)
        .map((row) => (row as { detail: string }).detail);
      const driver = filter.invoicing && !filter.party ? "s" : "o";
      assert.ok(
        plan.some((line) => new RegExp(`^SEARCH ${driver} USING (COVERING )?${index} `).test(line)),
        `${name}: ${plan.join(" | ")}`,
      );
      assert.ok(
        plan.some((line) =>
          /^SEARCH l USING PRIMARY KEY \(company_id=\? AND order_id=\?\)$/.test(line),
        ),
        `${name}: ${plan.join(" | ")}`,
      );
      return { scenario: name, plan };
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
      const expected = expectedContext(filter);
      const rawMs: number[] = [];
      for (let iteration = 0; iteration < warmups + samples; iteration++) {
        const started = performance.now();
        const context = await read(request(filter));
        const elapsed = performance.now() - started;
        assert.deepEqual(context, expected, name);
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

export async function aiInterpretTradeOrderListBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-interpret-order-list-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    const { lines } = await seed(filename);
    await checkConstants(filename);
    const plans = checkPlans(filename);
    const context = await measureScenarios(filename);
    return {
      kind: "production-worker-ai-interpret-trade-order-list-context-read",
      ledger: `TORD list fixture of ${orders} orders and ${lines} lines`,
      warmups,
      samples,
      machine: machine(),
      plans,
      context,
      pass: context.scenarios.every((scenario) => scenario.pass),
      note: "The AI-19 tradeOrderList context (one summary statement, side × currency groups) through the production worker. No model call.",
    };
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (import.meta.main) {
  const output = process.argv[2];
  if (!output)
    throw new Error(
      "Usage: node packages/infra/bench/ai-interpret-trade-order-list.ts OUTPUT.json",
    );
  const result = await aiInterpretTradeOrderListBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const summary = result.context.scenarios.map(({ scenario, p50Ms, p95Ms }) => ({
    scenario,
    p50Ms,
    p95Ms,
  }));
  console.log(JSON.stringify({ output, summary }));
  if (!result.pass) throw new Error(`AI-19 tradeOrderList context p95 > ${BUDGET_MS}ms`);
}

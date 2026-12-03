// PERF-AGE AC6 (D871 ⑤): trade report reads on the D797 ledger (FX-10a fixture plus F4's 100,000
// USD AR items) at the PG-05 boundary (loopback HTTP through full body read and client contract
// parse), month 2027-01, 4 warmups + 24 samples, each p95 ≤ 1,000 ms. Also records the time
// migration 035's SQL takes to backfill the month-end cache on this ledger (AC5, budget ≤ 60 s).
//   node packages/infra/bench/trade-ageing.ts OUTPUT.json
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { tradeReconciliationSchema, tradeReportSchema } from "@erp/core/contracts";
import { ageingCacheNames } from "../src/storage/migrations.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";
import { machine, samples, startProduction, summarizeTradeSamples, warmups } from "./trade-http.ts";

const READ_BUDGET_MS = 1000;
const BACKFILL_BUDGET_MS = 60_000;
const MONTH = "2027-01";
const migration = new URL("../migrations/sqlite/035-open-item-month-balances.sql", import.meta.url);
const report = `/api/v1/trade/reports/open-items?company=${COMPANY}`;
const scenarios = [
  { name: "report-open-items-2027-01-first-100", path: `${report}&month=${MONTH}&limit=100` },
  { name: "report-open-items-all-first-100", path: `${report}&limit=100` },
  {
    name: "gl-reconciliation-2027-01",
    path: `/api/v1/trade/reports/reconciliation?company=${COMPANY}&month=${MONTH}`,
    reconciliation: true,
  },
] as const;

const cacheRows = (db: Database.Database) =>
  JSON.stringify(
    db.prepare("SELECT * FROM open_item_month_balances ORDER BY company_id, item_id, month").all(),
  );

/** Drops what 035 created, then times its SQL (backfill included) and checks the rows match. */
async function timeBackfill(filename: string) {
  const sql = await readFile(migration, "utf8");
  const db = new Database(filename);
  try {
    const maintained = cacheRows(db);
    for (const name of [...ageingCacheNames].reverse()) {
      const [kind, object] = name.split(":");
      db.exec(`DROP ${kind?.toUpperCase()} ${object}`);
    }
    const started = performance.now();
    db.transaction(() => db.exec(sql))();
    const ms = Number((performance.now() - started).toFixed(2));
    assert.equal(cacheRows(db), maintained, "Backfill differs from the trigger-maintained rows");
    const rows = db.prepare("SELECT count(*) AS n FROM open_item_month_balances").get() as {
      n: number;
    };
    const items = db.prepare("SELECT count(*) AS n FROM open_items").get() as { n: number };
    return {
      ms,
      budgetMs: BACKFILL_BUDGET_MS,
      pass: ms <= BACKFILL_BUDGET_MS,
      rows: rows.n,
      items: items.n,
    };
  } finally {
    db.close();
  }
}

async function readScenarios(filename: string) {
  const server = await startProduction(filename);
  try {
    const results = [];
    for (const scenario of scenarios) {
      const rawMs: number[] = [];
      for (let iteration = 0; iteration < warmups + samples; iteration++) {
        const { ms } =
          "reconciliation" in scenario
            ? await server.http(scenario.path, tradeReconciliationSchema)
            : await server.http(scenario.path, tradeReportSchema);
        if (iteration >= warmups) rawMs.push(Number(ms.toFixed(2)));
      }
      results.push({
        name: scenario.name,
        path: scenario.path,
        ...summarizeTradeSamples(rawMs, READ_BUDGET_MS),
      });
    }
    return results;
  } finally {
    await server.close();
  }
}

export async function tradeAgeingBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-trade-ageing-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    const backfill = await timeBackfill(filename);
    const reads = await readScenarios(filename);
    return {
      kind: "loopback-http-trade-reports-with-month-end-cache",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      month: MONTH,
      machine: machine(),
      backfill,
      reads,
      pass: backfill.pass && reads.every((read) => read.pass),
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/trade-ageing.ts OUTPUT.json");
  const result = await tradeAgeingBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const brief = result.reads.map(({ name, p50Ms, p95Ms, pass }) => ({ name, p50Ms, p95Ms, pass }));
  console.log(JSON.stringify({ output, backfill: result.backfill, reads: brief }));
  if (!result.pass) throw new Error("PERF-AGE trade ageing benchmark gate failed");
}

// PERF-AGE AC6 (D871 ⑤, D874) and PERF-AGE-2 (D875 ⑤⑥): trade report and insights reads on the
// D797 ledger (FX-10a fixture plus F4's 100,000 USD AR items) at the PG-05 boundary (loopback HTTP
// through full body read and client contract parse), month 2027-01, 4 warmups + 24 samples.
// Absolute p95 budgets per scenario below; with a base build (`ERP_BENCH_BASE_ROOT`) every scenario
// also needs head p95 ≤ base p95 × 1.1 + 20 ms, the base build serving a copy of the same ledger
// (with migration 035 removed when the base build predates it). Also
// records the time 035's SQL takes to backfill the month-end cache on this ledger (AC5, ≤ 60 s).
//   [ERP_BENCH_BASE_ROOT=DIR] node packages/infra/bench/trade-ageing.ts OUTPUT.json
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import Database from "better-sqlite3";
import { tradeReconciliationSchema, tradeReportSchema } from "@erp/core/contracts";
import { insightsSchema } from "@erp/core/contracts/insights";
import { ageingCacheMigrationVersion, ageingCacheNames } from "../src/storage/migrations.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";
import { machine, samples, startProduction, summarizeTradeSamples, warmups } from "./trade-http.ts";

const BACKFILL_BUDGET_MS = 60_000;
const MONTH = "2027-01";
const headRoot = fileURLToPath(new URL("../../../", import.meta.url));
const migrationPath = "migrations/sqlite/035-open-item-month-balances.sql";
const migration = new URL(`../${migrationPath}`, import.meta.url);
const report = `/api/v1/trade/reports/open-items?company=${COMPANY}`;
const scenarios = [
  {
    name: "report-open-items-2027-01-first-100",
    path: `${report}&month=${MONTH}&limit=100`,
    budgetMs: 1000,
    contract: tradeReportSchema,
  },
  {
    name: "report-open-items-all-first-100",
    path: `${report}&limit=100`,
    budgetMs: 1000,
    contract: tradeReportSchema,
  },
  {
    name: "gl-reconciliation-2027-01",
    path: `/api/v1/trade/reports/reconciliation?company=${COMPANY}&month=${MONTH}`,
    budgetMs: 1000,
    contract: tradeReconciliationSchema,
  },
  {
    name: "insights-list-2027-01",
    path: `/api/v1/insights?company=${COMPANY}&month=${MONTH}`,
    budgetMs: 1000,
    contract: insightsSchema,
  },
] as const;

type Start = typeof startProduction;
type Contract = { parse(value: unknown): unknown };
type Read = { name: string; p50Ms: number; p95Ms: number; pass: boolean };

const cacheRows = (db: Database.Database) =>
  JSON.stringify(
    db.prepare("SELECT * FROM open_item_month_balances ORDER BY company_id, item_id, month").all(),
  );

function dropAgeingCache(db: Database.Database) {
  for (const name of [...ageingCacheNames].reverse()) {
    const [kind, object] = name.split(":");
    db.exec(`DROP ${kind?.toUpperCase()} ${object}`);
  }
}

/** Drops what 035 created, then times its SQL (backfill included) and checks the rows match. */
async function timeBackfill(filename: string) {
  const sql = await readFile(migration, "utf8");
  const db = new Database(filename);
  try {
    const maintained = cacheRows(db);
    dropAgeingCache(db);
    const started = performance.now();
    db.transaction(() => db.exec(sql))();
    const ms = Number((performance.now() - started).toFixed(2));
    assert.equal(cacheRows(db), maintained, "Backfill differs from the trigger-maintained rows");
    const count = (table: string) =>
      (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    const rows = count("open_item_month_balances");
    const items = count("open_items");
    return { ms, budgetMs: BACKFILL_BUDGET_MS, pass: ms <= BACKFILL_BUDGET_MS, rows, items };
  } finally {
    db.close();
  }
}

/** The same ledger as the base build sees it: without 035's cache when the base predates it. */
async function baseLedger(baseRoot: string, filename: string) {
  const copy = `${filename}.base.sqlite`;
  await copyFile(filename, copy);
  if (existsSync(join(baseRoot, "packages", "infra", migrationPath))) return copy;
  const db = new Database(copy);
  try {
    db.transaction(() => {
      dropAgeingCache(db);
      db.prepare("DELETE FROM schema_migrations WHERE version = ?").run(
        ageingCacheMigrationVersion,
      );
    })();
  } finally {
    db.close();
  }
  return copy;
}

async function readScenarios(filename: string, start: Start) {
  const server = await start(filename);
  try {
    const results = [];
    for (const { contract, ...scenario } of scenarios) {
      const rawMs: number[] = [];
      for (let iteration = 0; iteration < warmups + samples; iteration++) {
        const { ms } = await server.http(scenario.path, contract as Contract);
        if (iteration >= warmups) rawMs.push(Number(ms.toFixed(2)));
      }
      results.push({ ...scenario, ...summarizeTradeSamples(rawMs, scenario.budgetMs) });
    }
    return results;
  } finally {
    await server.close();
  }
}

async function baseReads(baseRoot: string, filename: string) {
  const bench = pathToFileURL(join(baseRoot, "packages", "infra", "bench", "trade-http.ts"));
  const { startProduction: startBase } = (await import(bench.href)) as { startProduction: Start };
  const copy = await baseLedger(baseRoot, filename);
  try {
    return await readScenarios(copy, startBase);
  } finally {
    for (const suffix of ["", "-wal", "-shm"]) await rm(`${copy}${suffix}`, { force: true });
  }
}

/** D875 ⑥: head p95 ≤ base p95 × 1.1 + 20 ms in every scenario. */
function relativeGate(head: readonly Read[], base: readonly Read[]) {
  return head.map(({ name, p95Ms }) => {
    const baseP95Ms = base.find((read) => read.name === name)?.p95Ms;
    assert.ok(baseP95Ms !== undefined, `No base read for ${name}`);
    const limitMs = baseP95Ms * 1.1 + 20;
    const pass = p95Ms <= limitMs;
    return { name, baseP95Ms, headP95Ms: p95Ms, limitMs: Number(limitMs.toFixed(2)), pass };
  });
}

const revision = (root: string) =>
  execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

export async function tradeAgeingBenchmark(baseRoot: string | null) {
  const directory = await mkdtemp(join(tmpdir(), "erp-trade-ageing-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    const backfill = await timeBackfill(filename);
    const base = baseRoot ? await baseReads(baseRoot, filename) : null;
    const reads = await readScenarios(filename, startProduction);
    const relative = base ? relativeGate(reads, base) : null;
    return {
      kind: "loopback-http-trade-reports-with-month-end-cache",
      ledger: "D797 (FX-10a fixture + F4 100,000 USD AR items)",
      month: MONTH,
      revisions: { head: revision(headRoot), base: baseRoot ? revision(baseRoot) : null },
      machine: machine(),
      backfill,
      reads,
      baseReads: base,
      relative: relative ?? { skipped: "no base build given" },
      pass:
        backfill.pass &&
        reads.every((read) => read.pass) &&
        (relative?.every((check) => check.pass) ?? true),
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/trade-ageing.ts OUTPUT.json");
  const baseRoot = process.env.ERP_BENCH_BASE_ROOT
    ? resolve(process.env.ERP_BENCH_BASE_ROOT)
    : null;
  const result = await tradeAgeingBenchmark(baseRoot);
  const expectedBase = process.env.ERP_BENCH_BASELINE_SHA;
  if (expectedBase) assert.equal(result.revisions.base, expectedBase, "base build revision");
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  const brief = result.reads.map(({ name, p50Ms, p95Ms, pass }) => ({ name, p50Ms, p95Ms, pass }));
  console.log(
    JSON.stringify({ output, backfill: result.backfill, reads: brief, relative: result.relative }),
  );
  if (!result.pass) throw new Error("PERF-AGE trade ageing benchmark gate failed");
}

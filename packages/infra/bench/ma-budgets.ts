// FAMA-08 (D861): budget vs actual on the D797 ledger (FX-10a fixture plus F4's revaluation), with
// 500 budgetable accounts × 12 months of budgets. Gates over loopback HTTP, 4 warmups + 24 samples:
// GET /api/v1/ma/budget-actual for the heaviest month p95 ≤ 1,000 ms; PUT of 500 rows p95 ≤ 500 ms.
// Extra accounts copy an existing non-contra expense account's row; budgets are direct inserts.
//   node packages/infra/bench/ma-budgets.ts OUTPUT.json
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { budgetActualSchema, budgetViewSchema } from "@erp/core/contracts/management-accounting";
import { createApi } from "../src/http/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import { seedFxRevaluation } from "./fx-revaluation-fixture.ts";

const warmups = 4;
const samples = 24;
const accounts = 500;
/** The fixture's heaviest month: 200 vouchers, 233,000 lines in all. */
const month = "2026-12";
const months = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`);
const budgetable = `SELECT code FROM accounts WHERE company_id=? AND active=1 AND contra_of IS NULL
AND category IN ('REVENUE','EXPENSE') ORDER BY code`;

/** Tops the company up to 500 budgetable accounts and gives each one a budget in every month. */
function seedBudgets(filename: string) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    db.transaction(() => {
      const existing = db.prepare(budgetable).all(COMPANY) as { code: string }[];
      db.prepare(
        "CREATE TEMP TABLE template AS SELECT * FROM accounts WHERE company_id=? AND code=?",
      ).run(COMPANY, existing.find(({ code }) => code.startsWith("6"))?.code ?? existing[0]?.code);
      const rename = db.prepare("UPDATE temp.template SET code=?, name=?");
      const copy = db.prepare("INSERT INTO accounts SELECT * FROM temp.template");
      for (let code = 7000; existing.length + code - 7000 < accounts; code++) {
        rename.run(String(code), `Synthetic budget ${code}`);
        copy.run();
      }
      const codes = (db.prepare(budgetable).all(COMPANY) as { code: string }[]).map((r) => r.code);
      const head = db.prepare(
        "INSERT INTO ma_budget_months(company_id,month,revision,recorded_at) VALUES(?,?,1,?)",
      );
      const line = db.prepare(
        "INSERT INTO ma_budget_lines(company_id,month,account_code,amount_minor) VALUES(?,?,?,?)",
      );
      for (const budgetMonth of months) {
        head.run(COMPANY, budgetMonth, "2026-01-01T00:00:00.000Z");
        for (const [index, code] of codes.entries())
          line.run(COMPANY, budgetMonth, code, 100_000 + index);
      }
    })();
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    return db
      .prepare(
        `SELECT (SELECT count(*) FROM (${budgetable.replace("?", "'DEFAULT'")})) AS accounts,
(SELECT count(*) FROM ma_budget_lines) AS budgetLines,
(SELECT count(*) FROM journal_lines WHERE company_id='DEFAULT' AND period='${month}') AS monthLines`,
      )
      .get();
  } finally {
    db.close();
  }
}

async function measure(name: string, budgetMs: number, once: (index: number) => Promise<void>) {
  const rawMs: number[] = [];
  for (let index = 0; index < warmups + samples; index++) {
    const started = performance.now();
    await once(index);
    if (index >= warmups) rawMs.push(performance.now() - started);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) =>
    Number((sorted[Math.ceil(samples * fraction) - 1] ?? NaN).toFixed(2));
  return {
    scenario: name,
    warmups,
    samples,
    p50Ms: at(0.5),
    p95Ms: at(0.95),
    budgetMs,
    pass: at(0.95) <= budgetMs,
  };
}

async function run(origin: string) {
  const query = new URLSearchParams({ company: COMPANY, month });
  const read = await measure("budget-actual, heaviest month", 1000, async () => {
    const response = await fetch(`${origin}/api/v1/ma/budget-actual?${query}`);
    assert.equal(response.status, 200);
    const actual = budgetActualSchema.parse(await response.json());
    assert.ok(actual.rows.length >= accounts);
  });
  const view = budgetViewSchema.parse(
    await (await fetch(`${origin}/api/v1/ma/budgets?${query}`)).json(),
  );
  assert.equal(view.accounts.length, accounts);
  let revision = view.revision;
  const save = await measure("save 500 rows", 500, async (index) => {
    const rows = view.accounts.map(({ code }, n) => ({ account: code, amount: `${index + n}.25` }));
    const response = await fetch(`${origin}/api/v1/ma/budgets`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ company: COMPANY, month, revision, rows }),
    });
    assert.equal(response.status, 200, await response.clone().text());
    revision = budgetViewSchema.parse(await response.json()).revision;
  });
  return [read, save];
}

export async function maBudgetsBenchmark() {
  const directory = await mkdtemp(join(tmpdir(), "erp-ma-budgets-bench-"));
  const filename = join(directory, "synthetic.sqlite");
  let executor: SqliteExecutor | undefined;
  let api: Awaited<ReturnType<typeof createApi>> | undefined;
  try {
    await generateFxFixture(filename);
    await seedFxRevaluation(filename);
    const fixture = seedBudgets(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      ...executor.services(),
      logError: () => undefined,
    });
    const results = await run(new URL(await api.listen()).origin);
    const environment = { node: process.version, platform: process.platform, release: release() };
    return {
      kind: "loopback-http-ma-budgets",
      ...environment,
      cpu: cpus()[0]?.model,
      fixture,
      results,
    };
  } finally {
    await api?.close();
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
if (import.meta.main) {
  const output = process.argv[2];
  if (!output) throw new Error("Usage: node packages/infra/bench/ma-budgets.ts OUTPUT.json");
  const result = await maBudgetsBenchmark();
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
  if (!result.results.every(({ pass }) => pass)) process.exitCode = 1;
}

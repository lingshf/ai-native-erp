// FAMA-03 (D857): hot-read p95 of the two CVP endpoints. Standalone evidence (not in the PR suite):
//   node packages/infra/bench/ma-cvp.ts
// Budgets (FAMA §FAMA-03): POST /api/v1/ma/cvp p95 <= 50 ms; POST /api/v1/ma/cvp/actuals p95 <=
// 1,000 ms over 10,000 invoices. Worst case for the actuals read: every invoice is an AR sale of
// the measured product in the measured month, each with one line (1 CUP at 60.00) and one issue
// (cost 36.00), so every row joins. Rows are written by seedInvoiceList plus direct inserts with
// foreign keys ON, checked with PRAGMA foreign_key_check.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { ma1Cvp } from "@erp/core/textbook";
import { createApi } from "../src/http/index.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import {
  fixtureDocumentId,
  fixtureJournalId,
  type InvoiceListRow,
  seedInvoiceList,
} from "../test/support/trade-invoice-list-fixture.ts";

const invoices = 10_000;
const warmups = 10;
const samples = 60;
const company = "DEFAULT";
const product = "CUP";
const month = "2026-01";

function* rows(): Generator<InvoiceListRow> {
  for (let n = 1; n <= invoices; n++)
    yield {
      sequence: n,
      side: "AR",
      party: "P01",
      accountingDate: `${month}-${String(1 + (n % 31)).padStart(2, "0")}`,
    };
}

/** One CUP line and one issue per invoice; the product is a stock product with zero-rated sales. */
function seedLines(filename: string) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    const line = db.prepare(
      "INSERT INTO trade_document_lines VALUES(?,?,'L1',1,?,'4000','Z0','Z0','0','1',1000000,'60.00','0','0',6000,0,6000,0,NULL,NULL,NULL,'notApplicable')",
    );
    const issue = db.prepare(
      "INSERT INTO inventory_movements(company_id,kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,journal_id) VALUES(?,'issue',?,?,?,'L1',1000000,3600,?)",
    );
    db.transaction(() => {
      db.prepare(
        "INSERT INTO trade_tax_codes VALUES(?,'Z0','Zero rated',1,1,'2026-01-01','2026-12-31','zero','[]','0',NULL,NULL)",
      ).run(company);
      db.prepare(
        "INSERT INTO trade_products VALUES(?,?,'Fictional cup',1,1,'2026-01-01','2026-12-31','stock',NULL,'4000','[\"Z0\"]','{}','1000','5000',NULL,NULL)",
      ).run(company, product);
      for (const row of rows()) {
        const id = fixtureDocumentId(row.sequence);
        line.run(company, id, product);
        issue.run(company, product, row.accountingDate, id, fixtureJournalId);
      }
    })();
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    return db
      .prepare(
        "SELECT (SELECT count(*) FROM trade_documents WHERE side='AR') AS invoices,(SELECT count(*) FROM trade_document_lines) AS lines,(SELECT count(*) FROM inventory_movements) AS issues",
      )
      .get();
  } finally {
    db.close();
  }
}

const percentile = (sorted: readonly number[], fraction: number) =>
  sorted[Math.ceil(sorted.length * fraction) - 1] as number;

async function measure(
  origin: string,
  name: string,
  path: string,
  body: unknown,
  expected: unknown,
  budgetMs: number,
) {
  const once = async () => {
    const started = performance.now();
    const response = await fetch(`${origin}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    assert.equal(response.status, 200, text);
    return { ms: performance.now() - started, json: JSON.parse(text) as unknown };
  };
  assert.deepEqual((await once()).json, expected, name);
  for (let index = 0; index < warmups; index++) await once();
  const rawMs: number[] = [];
  for (let index = 0; index < samples; index++) {
    const sample = await once();
    assert.deepEqual(sample.json, expected, name);
    rawMs.push(sample.ms);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const fixed = (value: number) => Number(value.toFixed(2));
  return {
    scenario: name,
    path,
    warmups,
    samples,
    p50Ms: fixed(percentile(sorted, 0.5)),
    p95Ms: fixed(percentile(sorted, 0.95)),
    p99Ms: fixed(percentile(sorted, 0.99)),
    maxMs: fixed(sorted.at(-1) as number),
    budgetMs,
    pass: percentile(sorted, 0.95) <= budgetMs,
    rawMs: rawMs.map(fixed),
  };
}

const directory = await mkdtemp(join(tmpdir(), "erp-fama03-bench-"));
try {
  const filename = join(directory, "ledger.sqlite");
  const seededAt = performance.now();
  assert.equal(await seedInvoiceList(filename, ["P01"], rows()), invoices);
  const fixture = seedLines(filename);
  assert.deepEqual(fixture, { invoices, lines: invoices, issues: invoices });
  console.info(
    JSON.stringify({
      node: process.version,
      platform: process.platform,
      release: release(),
      cpu: cpus()[0]?.model,
      fixture,
      seedMs: Math.round(performance.now() - seededAt),
    }),
  );
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    ...executor.services(),
    logError: () => undefined,
  });
  try {
    const origin = new URL(await api.listen()).origin;
    const results = [
      await measure(
        origin,
        "calculate MA-1",
        "/api/v1/ma/cvp",
        ma1Cvp.inputs,
        { status: "result", ...ma1Cvp.expected },
        50,
      ),
      await measure(
        origin,
        "actuals over 10,000 invoices",
        "/api/v1/ma/cvp/actuals",
        { company, month, product, expenseAccounts: ["5100"] },
        {
          status: "result",
          currency: "CNY",
          volume: "10000",
          revenue: "600000.00",
          cost: "360000.00",
          price: "60",
          unitVariableCost: "36",
          fixedCost: "0.00",
        },
        1_000,
      ),
    ];
    for (const result of results) console.info(JSON.stringify(result));
    console.info(
      JSON.stringify({
        summary: results.map(({ scenario, p50Ms, p95Ms, p99Ms, maxMs, budgetMs, pass }) => ({
          scenario,
          p50Ms,
          p95Ms,
          p99Ms,
          maxMs,
          budgetMs,
          pass,
        })),
      }),
    );
    assert.ok(results.every((result) => result.pass));
  } finally {
    await api.close();
    await executor.close();
  }
} finally {
  await rm(directory, { recursive: true, force: true });
}

// TORD-03 / TORD-05 / TORD-06 / PG-05: hot-read p95 of GET /api/v1/trade/orders on 10,000 synthetic orders
// with 1–20 lines each, unfiltered and filtered. Standalone evidence (not part of the PR fast suite):
//   node packages/infra/bench/trade-order-list.ts
// Fixture rules: trade-order-list-fixture.ts.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { cpus, release, tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import type { TradeOrderListQuery } from "@erp/core/application";
import { tradeOrderPageSchema } from "@erp/core/contracts";
import { createApi } from "../src/http/index.ts";
import { tradeOrderPageStatement, tradeOrderStatuses } from "../src/storage/trade-documents.ts";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { invoicingOf, orderId, orders, seed } from "./trade-order-list-fixture.ts";

const warmups = 10;
const samples = 60;
const budgetMs = 1_000;
const limit = 100;

function percentile(sorted: readonly number[], fraction: number) {
  return sorted[Math.ceil(sorted.length * fraction) - 1] as number;
}

interface Scenario {
  readonly name: string;
  readonly query: TradeOrderListQuery;
  readonly expected: {
    readonly items: number;
    readonly first: string;
    readonly next: string | null;
  };
}
const pathOf = ({ query }: Scenario) => {
  const params = new URLSearchParams({ company: "DEFAULT", limit: String(query.limit) });
  for (const key of ["cursor", "party", "side", "invoicing", "from", "to"] as const) {
    const value = query[key];
    if (value !== undefined) params.set(key, value);
  }
  return `/api/v1/trade/orders?${params}`;
};

async function measure(origin: string, scenario: Scenario) {
  const path = pathOf(scenario);
  const once = async () => {
    const started = performance.now();
    const response = await fetch(`${origin}${path}`);
    const text = await response.text();
    assert.equal(response.status, 200, text);
    const page = tradeOrderPageSchema.parse(JSON.parse(text));
    return { ms: performance.now() - started, page, bytes: Buffer.byteLength(text) };
  };
  // The page must be the expected one before anything is timed (scenario (c) scans to the end).
  const check = (page: Awaited<ReturnType<typeof once>>["page"]) => {
    assert.equal(page.items.length, scenario.expected.items, scenario.name);
    assert.equal(page.items[0]?.orderId, scenario.expected.first, scenario.name);
    assert.equal(page.nextCursor, scenario.expected.next, scenario.name);
    // Base (pre-TINV-03) pages carry no invoicing; the same bench file runs on both.
    for (const item of page.items) {
      const invoicing = (item as { invoicing?: string }).invoicing;
      if (invoicing !== undefined) {
        assert.equal(invoicing, invoicingOf(Number(item.orderId.slice(3))), item.orderId);
      }
    }
  };
  check((await once()).page);
  for (let index = 0; index < warmups; index++) await once();
  const rawMs: number[] = [];
  let last: Awaited<ReturnType<typeof once>> | undefined;
  for (let index = 0; index < samples; index++) {
    last = await once();
    rawMs.push(last.ms);
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  assert.ok(last);
  check(last.page);
  return {
    scenario: scenario.name,
    path,
    warmups,
    samples,
    items: last.page.items.length,
    firstOrderId: last.page.items[0]?.orderId,
    nextCursor: last.page.nextCursor,
    responseBytes: last.bytes,
    p50Ms: Number(percentile(sorted, 0.5).toFixed(2)),
    p95Ms: Number(percentile(sorted, 0.95).toFixed(2)),
    p99Ms: Number(percentile(sorted, 0.99).toFixed(2)),
    maxMs: Number((sorted.at(-1) as number).toFixed(2)),
    budgetMs,
    pass: percentile(sorted, 0.95) <= budgetMs,
    rawMs: rawMs.map((value) => Number(value.toFixed(2))),
  };
}

// Deep continuation: cursor at order 9,500 of 10,000 (inside the last 10%).
const deep = orderId(9_500);
const scenarios: readonly Scenario[] = [
  {
    name: "(a) party=P01 first page",
    query: { limit, party: "P01" },
    expected: { items: 100, first: orderId(100), next: null },
  },
  {
    name: "(b) side=AR deep continuation",
    query: { limit, side: "AR", cursor: deep },
    expected: { items: 100, first: orderId(9_502), next: orderId(9_700) },
  },
  {
    name: "(c) December date long scan, limit 100",
    query: { limit, from: "2026-12-01", to: "2026-12-31" },
    expected: { items: 50, first: orderId(9_951), next: null },
  },
  {
    name: "(d) unfiltered first page",
    query: { limit },
    expected: { items: 100, first: orderId(1), next: orderId(100) },
  },
  {
    name: "(d) unfiltered deep continuation",
    query: { limit, cursor: deep },
    expected: { items: 100, first: orderId(9_501), next: orderId(9_600) },
  },
];
// TORD-06 scenarios, run only where the ledger has trade_order_invoicing (head; base rejects the
// parameter with 400).
const invoicingScenarios: readonly Scenario[] = [
  {
    name: "(e) invoicing=full first page",
    query: { limit, invoicing: "full" },
    expected: { items: 100, first: orderId(1), next: orderId(298) },
  },
  {
    name: "(f) invoicing=none deep continuation",
    query: { limit, invoicing: "none", cursor: deep },
    expected: { items: 100, first: orderId(9_503), next: orderId(9_800) },
  },
  {
    name: "(g) party=P01 invoicing=partial first page",
    query: { limit, party: "P01", invoicing: "partial" },
    expected: { items: 33, first: orderId(300), next: null },
  },
];

const directory = await mkdtemp(join(tmpdir(), "erp-tord05-bench-"));
try {
  const filename = join(directory, "ledger.sqlite");
  const seededAt = performance.now();
  const { lines, invoiceLines } = await seed(filename);
  console.info(
    JSON.stringify({
      node: process.version,
      platform: process.platform,
      release: release(),
      cpu: cpus()[0]?.model,
      orders,
      lines,
      invoiceLines,
      seedMs: Math.round(performance.now() - seededAt),
    }),
  );
  const raw = new Database(filename, { readonly: true });
  let active = scenarios;
  try {
    if (
      raw
        .prepare("SELECT count(*) FROM sqlite_schema WHERE name='trade_order_invoicing'")
        .pluck()
        .get()
    ) {
      active = [...scenarios, ...invoicingScenarios];
      const stored = raw
        .prepare(
          "SELECT status,count(*) AS orders FROM trade_order_invoicing GROUP BY status ORDER BY status",
        )
        .all();
      console.info(JSON.stringify({ stored }));
      assert.deepEqual(stored, [
        { status: "full", orders: Math.ceil(orders / 3) },
        { status: "none", orders: orders - Math.ceil(orders / 3) - Math.floor(orders / 3) },
        { status: "partial", orders: Math.floor(orders / 3) },
      ]);
      // B9: the stored status equals the TINV-03 recomputation from the invoice lines, order by order.
      const reader = {
        query: async (sql: string, values: readonly unknown[] = []) =>
          raw.prepare(sql).all(...values) as Record<string, unknown>[],
      };
      const storedOf = raw.prepare(
        "SELECT status FROM trade_order_invoicing WHERE company_id='DEFAULT' AND order_id=?",
      );
      for (let start = 1; start <= orders; start += 400) {
        const ids = Array.from({ length: Math.min(400, orders - start + 1) }, (_, n) =>
          orderId(start + n),
        );
        for (const [id, status] of await tradeOrderStatuses(reader, "DEFAULT", ids))
          assert.equal(storedOf.pluck().get(id), status, id);
      }
    }
    const fixture = raw
      .prepare(
        "SELECT count(DISTINCT party_id) AS parties,sum(party_id='P01') AS p01,sum(order_date>='2026-12-01') AS december,min(CASE WHEN order_date>='2026-12-01' THEN order_id END) AS firstDecember,max(CASE WHEN order_date<'2026-12-01' THEN order_date END) AS lastBefore,min(order_date) AS firstDate,sum(side='AP') AS ap FROM trade_orders",
      )
      .get();
    console.info(JSON.stringify({ fixture }));
    assert.deepEqual(fixture, {
      parties: 50,
      p01: 100,
      december: 50,
      firstDecember: orderId(9_951),
      lastBefore: "2026-11-30",
      firstDate: "2026-01-01",
      ap: orders / 2,
    });
    const invoices = raw
      .prepare(
        "SELECT count(*) AS documents,sum(status='cancelled') AS cancelled,(SELECT count(*) FROM trade_document_lines) AS lines,(SELECT count(DISTINCT order_id) FROM trade_document_lines) AS orders FROM open_items",
      )
      .get();
    console.info(JSON.stringify({ invoices }));
    assert.deepEqual(invoices, {
      documents: Math.ceil(orders / 3) + Math.floor(orders / 3) + 1,
      cancelled: 1,
      lines: invoiceLines,
      orders: Math.ceil(orders / 3) + Math.floor(orders / 3) + 1,
    });
    for (const scenario of active) {
      const statement = tradeOrderPageStatement("DEFAULT", {
        ...scenario.query,
      });
      console.info(
        JSON.stringify({
          plan: scenario.name,
          detail: raw
            .prepare(`EXPLAIN QUERY PLAN ${statement.sql}`)
            .all(...statement.values)
            .map((row) => (row as { detail: string }).detail),
        }),
      );
    }
  } finally {
    raw.close();
  }
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    ...executor.services(),
    logError: () => undefined,
  });
  try {
    const origin = new URL(await api.listen()).origin;
    const results = [];
    for (const scenario of active) {
      const result = await measure(origin, scenario);
      console.info(JSON.stringify(result));
      results.push(result);
    }
    console.info(
      JSON.stringify({
        summary: results.map(({ scenario, p50Ms, p95Ms, p99Ms, maxMs, pass }) => ({
          scenario,
          p50Ms,
          p95Ms,
          p99Ms,
          maxMs,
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

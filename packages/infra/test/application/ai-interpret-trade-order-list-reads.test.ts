// AI-19 (D1026) AC4, counted in two layers on real SQLite. Repository calls: the scope reads the
// company once, the summary once and each distinct foreign currency once (none past 10). SQL
// statements: the summary call executes exactly one statement, and the whole read's statement
// count follows the currency count only, never the order or line count. The plan uses the list's
// own indexes and the order line primary key.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, expect, it } from "vitest";
import {
  MasterDataService,
  type MasterDataRepository,
  readInterpretContext,
} from "@erp/core/application";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore, masterDataRepository } from "../../src/storage/master-data.ts";
import { sqliteBackend } from "../../src/storage/sqlite.ts";
import { tradeOrderListSummaryStatement } from "../../src/storage/trade-order-list-summary.ts";
import type { Connection } from "../../src/storage/types.ts";
import { arOrders, usdOrders } from "../support/ai-interpret-order-list-data.ts";
import { type StoredOrder, writeOrders } from "../support/ai-interpret-order-list-http.ts";
import { tradeCompany } from "../support/ai-interpret-trade.ts";

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});

/** A migrated ledger with company AI (CNY, scale 2) holding just `orders`. */
async function ledger(orders: readonly StoredOrder[]) {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai19-reads-"));
  directories.push(directory);
  const filename = join(directory, "ledger.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  try {
    const master = new MasterDataService(store);
    await master.initialize(2026);
    await master.createCompany({
      code: tradeCompany,
      name: "Synthetic",
      currency: "CNY",
      scale: 2,
      year: 2026,
      closeMode: "annual",
    });
  } finally {
    await store.close();
  }
  writeOrders(filename, orders);
  return filename;
}

/** Counts every SQL statement executed on `inner`. */
function countedConnection(inner: Connection) {
  const statements: string[] = [];
  const db: Connection = {
    ...inner,
    query: (text, parameters) => {
      statements.push(text);
      return inner.query(text, parameters);
    },
  };
  return { db, statements };
}

/** Records each repository call by name and the statements the summary call executes. */
function countedRepository(inner: MasterDataRepository, statements: readonly string[]) {
  const calls: string[] = [];
  let perSummary = 0;
  const repo = new Proxy(inner, {
    get(target, name, receiver) {
      const value = Reflect.get(target, name, receiver);
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        calls.push(String(name));
        const before = statements.length;
        const result = await value.apply(target, args);
        if (name === "tradeOrderListSummary") perSummary = statements.length - before;
        return result;
      };
    },
  });
  return { repo, calls, perSummary: () => perSummary };
}

const input = {
  company: tradeCompany,
  month: "2026-02",
  scope: { kind: "tradeOrderList" as const },
  teaching: false,
  language: "en" as const,
};

async function readsFor(filename: string) {
  const backend = sqliteBackend({ filename, readonly: true });
  const connection = await backend.acquire(true, false);
  try {
    const { db, statements } = countedConnection(connection);
    const counted = countedRepository(masterDataRepository(db), statements);
    const never = { now: (): string => expect.fail("the order list never reads the clock") };
    const context = await readInterpretContext(counted.repo, input, never);
    if (context.scope !== "tradeOrderList") throw new TypeError(context.scope);
    const { calls, perSummary } = counted;
    return { calls, statements: statements.length, perSummary: perSummary(), context };
  } finally {
    await connection.release();
    await backend.close();
  }
}

const scopeReads = (k: number) => [
  "company",
  "tradeOrderListSummary",
  ...Array(k).fill("currency"),
];
const foreign = ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];

it("reads the company, the summary and each distinct foreign currency once (AC4)", async () => {
  const cases: [string, readonly StoredOrder[], number][] = [
    ["CNY only", arOrders(3, ["CNY"]), 0],
    ["USD on both sides", [...usdOrders, ...arOrders(1, ["CNY"])], 1],
    ["two foreign", arOrders(3, ["CNY", "USD", "EUR"]), 2],
    ["ten foreign", arOrders(10, foreign), 10],
  ];
  for (const [name, orders, k] of cases) {
    const reads = await readsFor(await ledger(orders));
    expect(reads.calls, name).toEqual(scopeReads(k));
    expect(reads.perSummary, name).toBe(1);
  }
}, 120_000);

it("stops before any currency read past 10 currencies (AC4)", async () => {
  const reads = await readsFor(await ledger(arOrders(11, ["CNY", ...foreign])));
  expect(reads.calls).toEqual(scopeReads(0));
  expect(reads.context.groups).toHaveLength(11);
}, 60_000);

it("executes the same statements for 1 order of 1 line and 50 orders of 20 lines (AC4)", async () => {
  const one = await readsFor(await ledger(arOrders(1, ["USD"])));
  const many = await readsFor(await ledger(arOrders(50, ["USD"], 20)));
  expect(one.context).toMatchObject({ orderCount: 1, groups: [{ lineCount: 1 }] });
  expect(many.context).toMatchObject({ orderCount: 50, groups: [{ lineCount: 1000 }] });
  expect(many.statements).toBe(one.statements);
  expect(many.calls).toEqual(one.calls);
}, 60_000);

const planOf = (filename: string, filter: object) => {
  const statement = tradeOrderListSummaryStatement(tradeCompany, filter);
  const db = new Database(filename, { readonly: true });
  try {
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${statement.sql}`).all(...statement.values);
    return (rows as { detail: string }[]).map((row) => row.detail).join("\n");
  } finally {
    db.close();
  }
};

it("plans on the list's indexes and the order line primary key (AC4)", async () => {
  const filename = await ledger([...usdOrders, ...arOrders(5, ["CNY"])]);
  const lines = /SEARCH l USING PRIMARY KEY \(company_id=\? AND order_id=\?\)/;
  const byParty = planOf(filename, { party: "C5", invoicing: "none" });
  expect(byParty).toMatch(
    /SEARCH o USING INDEX trade_orders_party \(company_id=\? AND party_id=\?/,
  );
  expect(byParty).toMatch(lines);
  const byStatus = planOf(filename, { invoicing: "partial" });
  expect(byStatus).toMatch(/SEARCH s USING (COVERING )?INDEX trade_order_invoicing_status /);
  expect(byStatus).toMatch(lines);
}, 60_000);

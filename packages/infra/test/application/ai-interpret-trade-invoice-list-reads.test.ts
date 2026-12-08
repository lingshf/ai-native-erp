// AI-18 (D1021) AC4, counted in two layers on real SQLite. Repository calls: the scope reads the
// company once, the summary once and each distinct foreign currency once (none past 10). SQL
// statements: the summary call executes exactly one statement, and the whole read's statement
// count follows the currency count only, never the invoice count. The plan uses the list's own
// index and the open item primary key, and the buckets agree with the trade ageing read at D.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, expect, it } from "vitest";
import { type MasterDataRepository, readInterpretContext } from "@erp/core/application";
import { masterDataRepository } from "../../src/storage/master-data.ts";
import { sqliteBackend } from "../../src/storage/sqlite.ts";
import { tradeInvoiceListSummaryStatement } from "../../src/storage/trade-invoice-list-summary.ts";
import type { Connection } from "../../src/storage/types.ts";
import {
  DAY,
  FIXED_NOW,
  type Invoice,
  arInvoices,
  customer,
  invoices,
  orderId,
  seedListExtras,
  vendor,
} from "../support/ai-interpret-invoice-list-data.ts";
import { seedInvoiceList } from "../support/trade-invoice-list-fixture.ts";

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});

async function ledger(rows: readonly Invoice[]) {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai18-reads-"));
  directories.push(directory);
  const filename = join(directory, "ledger.sqlite");
  const parties = [vendor, customer].filter((code) => rows.some((row) => row.party === code));
  await seedInvoiceList(filename, parties, rows, rows.some((row) => row.orderId) ? [orderId] : []);
  seedListExtras(filename, rows, []);
  return filename;
}

/** Wraps `query` so every SQL statement the repository executes is counted. */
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

/** The repository calls made by the scope, in order, as in the AI-17 quote reads test. */
function countedRepository(inner: MasterDataRepository, calls: string[]) {
  return new Proxy(inner, {
    get(target, name, receiver) {
      const value = Reflect.get(target, name, receiver);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        calls.push(String(name));
        return value.apply(target, args);
      };
    },
  });
}

const input = {
  company: "DEFAULT",
  month: "2026-03",
  scope: { kind: "tradeInvoiceList" as const },
  teaching: false,
  language: "en" as const,
};

async function readsFor(filename: string) {
  const backend = sqliteBackend({ filename, readonly: true });
  const connection = await backend.acquire(true, false);
  try {
    const { db, statements } = countedConnection(connection);
    const calls: string[] = [];
    const repo = countedRepository(masterDataRepository(db), calls);
    let perSummary = 0;
    const context = await readInterpretContext(
      new Proxy(repo, {
        get: (target, name, receiver) =>
          name === "tradeInvoiceListSummary"
            ? async (...args: Parameters<typeof repo.tradeInvoiceListSummary>) => {
                const before = statements.length;
                const rows = await target.tradeInvoiceListSummary(...args);
                perSummary = statements.length - before;
                return rows;
              }
            : Reflect.get(target, name, receiver),
      }),
      input,
      { now: () => FIXED_NOW },
    );
    return { calls, statements: statements.length, perSummary, context };
  } finally {
    await connection.release();
    await backend.close();
  }
}

const scopeReads = (k: number) => [
  "company",
  "tradeInvoiceListSummary",
  ...Array(k).fill("currency"),
];

it("reads the company, the summary and each distinct foreign currency once (AC4)", async () => {
  const cases: [string, readonly Invoice[], number][] = [
    ["CNY only", invoices.filter((row) => row.currency === "CNY"), 0],
    ["USD on both sides", invoices, 1],
    ["two foreign", arInvoices(3, ["CNY", "USD", "EUR"]), 2],
    [
      "ten foreign",
      arInvoices(10, ["AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"]),
      10,
    ],
  ];
  for (const [name, rows, k] of cases) {
    const reads = await readsFor(await ledger(rows));
    expect(reads.calls, name).toEqual(scopeReads(k));
    expect(reads.perSummary, name).toBe(1);
  }
}, 120_000);

it("stops before any currency read past 10 currencies (AC4)", async () => {
  const eleven = ["CNY", "AUD", "CAD", "CHF", "EUR", "GBP", "HKD", "JPY", "NZD", "SGD", "USD"];
  const reads = await readsFor(await ledger(arInvoices(11, eleven)));
  expect(reads.calls).toEqual(scopeReads(0));
  expect(reads.context.groups).toHaveLength(11);
}, 60_000);

it("executes the same statements for 1 and 50 invoices (AC4)", async () => {
  const one = await readsFor(await ledger(arInvoices(1, ["USD"])));
  const fifty = await readsFor(await ledger(arInvoices(50, ["USD"])));
  expect(one.context.invoiceCount).toBe(1);
  expect(fifty.context.invoiceCount).toBe(50);
  expect(fifty.statements).toBe(one.statements);
  expect(fifty.calls).toEqual(one.calls);
}, 60_000);

const planOf = (filename: string, filter: object) => {
  const statement = tradeInvoiceListSummaryStatement("DEFAULT", filter, DAY);
  const db = new Database(filename, { readonly: true });
  try {
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${statement.sql}`).all(...statement.values);
    return (rows as { detail: string }[]).map((row) => row.detail).join("\n");
  } finally {
    db.close();
  }
};

it("plans on the list's index and the open item primary key (AC4)", async () => {
  const filename = await ledger(invoices);
  const unfiltered = planOf(filename, {});
  expect(unfiltered).toMatch(/trade_documents_company/);
  expect(unfiltered).toMatch(/SEARCH o USING PRIMARY KEY \(company_id=\? AND item_id=\?\)/);
  expect(planOf(filename, { party: vendor })).toMatch(/trade_documents_party/);
}, 60_000);

const bucketKeys = [
  "notDue",
  "overdue1_30",
  "overdue31_60",
  "overdue61_90",
  "overdue91Plus",
] as const;
const minor = (amount: string) => Number(amount.replace(".", ""));

it("splits the open remainder into the same buckets as the trade ageing read at D (AC3)", async () => {
  // The ageing read derives remainders from settlements (not written here) and needs FX sources for
  // foreign items, so compare unsettled open invoices relabelled CNY: still every due-date edge.
  const unsettled = invoices.filter((row) => row.status === "open");
  const filename = await ledger(
    unsettled.map((row) => ({ ...row, currency: "CNY", remaining: row.gross })),
  );
  const { context } = await readsFor(filename);
  const backend = sqliteBackend({ filename, readonly: true });
  const connection = await backend.acquire(true, false);
  try {
    const repo = masterDataRepository(connection);
    for (const side of ["AP", "AR"] as const) {
      const ageing = await repo.tradeAgeing("DEFAULT", { side }, DAY, DAY, 0);
      const expected = ageing.totals.map((total) => [
        total.currency,
        bucketKeys.map((key) => total[key]),
      ]);
      const sent = context.groups
        .filter((group) => group.side === side)
        .map((group) => [group.currency, bucketKeys.map((key) => minor(group[key]))]);
      expect(sent, side).toEqual(expect.arrayContaining(expected));
      expect(sent, side).toHaveLength(expected.length);
    }
  } finally {
    await connection.release();
    await backend.close();
  }
}, 60_000);

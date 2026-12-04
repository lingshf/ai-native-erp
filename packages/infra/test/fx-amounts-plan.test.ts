// FX-04 acceptance 8 (F5, D745): over 10,000 accounting-currency open items every statement of the
// reconciliation and ageing reads reaches open_items by its intended path and the side tables only
// by their key prefixes (D874: the scope reports count missing sources in their aggregate pass); and at run time accounting-currency rows never read a side table, while a
// foreign item trips the source guards and, with its H₀ present, the CASE's foreign branch.
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { insertFxItemAmounts } from "../src/storage/fx-amounts.ts";
import { tradeReportingRepository } from "../src/storage/trade-reporting.ts";
import { addForeignItem, rawConnection, usdRate, withRaw } from "./support/fx-amounts-fixture.ts";
import { foreignLedgers } from "./support/fx-amounts-ledger.ts";
import { fxAgeingDate, fxCutoff } from "./support/fx-fixture.ts";

const company = "DEFAULT";
const foreignLedger = foreignLedgers("plan");
const sideTables = [
  "fx_document_amounts",
  "fx_document_line_amounts",
  "fx_item_amounts",
  "fx_settlement_amounts",
  "fx_action_item_amounts",
  "fx_unrealized_entries",
  "journal_line_currency",
];
// Read only inside the CASE's foreign branch, never by the source guards.
const caseOnlyTables = ["fx_settlement_amounts", "fx_action_item_amounts", "fx_unrealized_entries"];

const cutoffRange =
  "SEARCH o USING INDEX open_items_reporting (company_id=? AND accounting_date<?)";
const itemPoint = "SEARCH o USING PRIMARY KEY (company_id=? AND item_id=?)";
const pageWalk = "SEARCH o USING PRIMARY KEY (company_id=? AND item_id>?)";
const guardProbe = "SEARCH f USING PRIMARY KEY (company_id=? AND item_id=?) LEFT-JOIN";
const cacheSeek = "SEARCH b USING PRIMARY KEY (company_id=? AND item_id=? AND month<?)";
// The side-table aliases of fx-amounts-reads.ts: f item, x settlement/action, u unrealized.
const foreignBranch = [
  "SEARCH f USING PRIMARY KEY (company_id=? AND item_id=?)",
  "SEARCH x USING PRIMARY KEY (company_id=? AND settlement_id=? AND item_id=?)",
  "SEARCH x USING PRIMARY KEY (company_id=? AND action_id=? AND item_id=?)",
  "SEARCH u USING PRIMARY KEY (company_id=? AND item_id=?)",
];

/** The plan lines reading `alias`; the reconciliation's `opening o` CTE join is not open_items. */
const access = (plan: string[], alias: string) =>
  plan
    .filter((line) => /^(?:SEARCH|SCAN) /u.test(line) && line.split(" ")[1] === alias)
    .filter((line) => !line.includes("AUTOMATIC COVERING INDEX (account=?)"));
const sideTableAccess = (plan: string[]) => ["f", "x", "u"].flatMap((alias) => access(plan, alias));

type Repository = ReturnType<typeof tradeReportingRepository>;
const reconcile = (repo: Repository) => repo.tradeReconciliation(company, fxCutoff);
const ageing = (repo: Repository) =>
  repo.tradeReport(company, {}, fxCutoff, fxAgeingDate, { limit: 500 });
const itemRead = (id: string) => (repo: Repository) =>
  repo.tradeReportItem(company, id, fxCutoff, fxAgeingDate);

/** Runs `read` over a read-only handle; `plans` holds each statement's plan in issue order. */
async function planned<T>(filename: string, read: (repo: Repository) => Promise<T>) {
  const db = new Database(filename, { readonly: true });
  const plans: string[][] = [];
  try {
    const repo = tradeReportingRepository({
      async query(sql, values = []) {
        const plan = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...values) as { detail: string }[];
        plans.push(plan.map(({ detail }) => detail));
        return db.prepare(sql).all(...values) as Record<string, unknown>[];
      },
    });
    return { result: await read(repo), plans };
  } finally {
    db.close();
  }
}
const result = async <T>(filename: string, read: (repo: Repository) => Promise<T>) =>
  (await planned(filename, read)).result;
const allReads = async (filename: string, itemId: string) => ({
  reconciliation: await result(filename, reconcile),
  ageing: await result(filename, ageing),
  item: await result(filename, itemRead(itemId)),
});

/** `count` copies of the first AP open item (UUID-shaped ids), one INSERT…SELECT per table. */
function addAccountingItems(db: Database.Database, count: number): void {
  const template = db
    .prepare("SELECT item_id FROM open_items WHERE side='AP' LIMIT 1")
    .pluck()
    .get();
  const id = "printf('%08x-0000-4000-8000-%012x',n,n)";
  const replaced: Record<string, string> = { item_id: id, external_no: `'BULK-'||n` };
  for (const table of ["trade_item_sources", "open_items", "trade_invoice_terms"]) {
    const columns = (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(
      ({ name }) => name,
    );
    db.prepare(
      `WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<?)
       INSERT INTO ${table}(${columns.join(",")})
       SELECT ${columns.map((c) => replaced[c] ?? c).join(",")} FROM ${table}, seq WHERE item_id=?`,
    ).run(count, template);
  }
}

/** Swaps each of `tables` for a same-named view whose every column is json('trap'). */
const trap = (tables: string[]) => (db: Database.Database) => {
  db.pragma("foreign_keys = OFF");
  db.exec("CREATE TABLE IF NOT EXISTS trap(t TEXT); INSERT INTO trap VALUES('trap');");
  for (const table of tables) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    db.exec(`DROP TABLE ${table}`);
    const select = columns.map(({ name }) => `json(t) ${name}`).join(",");
    db.exec(`CREATE VIEW ${table} AS SELECT ${select} FROM trap`);
  }
};

const firstItem = (filename: string) =>
  withRaw(filename, (db) => db.prepare("SELECT item_id FROM open_items LIMIT 1").pluck().get());

describe("the reads' query plans over 10,000 items", () => {
  it("range by cutoff in aggregates, walk keys on the page, probe side tables and the cache by key", async () => {
    const filename = await foreignLedger("plans.sqlite");
    await withRaw(filename, (db) => addAccountingItems(db, 10_000));
    const itemId = (await firstItem(filename)) as string;
    const reconciliation = await planned(filename, reconcile);
    const list = await planned(filename, ageing);
    const item = await planned(filename, itemRead(itemId));
    expect(list.result.items.length).toBeGreaterThan(400);
    const [aggregate = []] = reconciliation.plans;
    const [page = [], totals = []] = list.plans;
    const [itemGuard = [], detail = []] = item.plans;
    expect([reconciliation.plans, list.plans, item.plans].map((p) => p.length)).toEqual([1, 2, 2]);

    expect(access(itemGuard, "o")).toEqual([itemPoint]);
    expect(sideTableAccess(itemGuard)).toEqual([guardProbe]);

    const [itemProbe = "", ...rest] = foreignBranch;
    // PERF-AGE-2 (D897 ①): behind the read-once barrier the totals probe f's H₀ once per item for
    // both the folded source count (D874) and the foreign branch; GL reconciliation reads without
    // the barrier, so SQLite inlines the probe into each use, as before.
    for (const [aggregated, probes] of [
      [aggregate, [itemProbe, itemProbe]],
      [totals, [itemProbe]],
    ] as const) {
      expect(access(aggregated, "o").length).toBeGreaterThan(0);
      for (const line of access(aggregated, "o")) expect(line).toBe(cutoffRange);
      expect(sideTableAccess(aggregated)).toEqual([...probes, ...rest]);
    }
    // PERF-AGE (D874): one cache seek per item, whether summed or joined for the page.
    for (const plan of [aggregate, page, totals, detail])
      expect(access(plan, "b")).toEqual([cacheSeek]);
    // The ordered page keeps its keyset walk; its scope is the guard's and the totals' range.
    expect(access(page, "o")).toEqual([pageWalk]);
    expect(access(detail, "o")).toEqual([itemPoint]);

    // FX-13a (D828): the ageing page and detail reuse the aggregate's foreign branch.
    for (const plan of [page, detail]) expect(sideTableAccess(plan)).toEqual(foreignBranch);
  });
});

describe("the runtime trap", () => {
  it("never reads a side table for accounting-currency rows", async () => {
    const filename = await foreignLedger("trap.sqlite");
    const itemId = (await firstItem(filename)) as string;
    const baseline = await allReads(filename, itemId);
    await withRaw(filename, trap(sideTables));
    expect(await allReads(filename, itemId)).toEqual(baseline);
  });

  it("trips each source guard on a foreign item in its scope, and only there", async () => {
    const filename = await foreignLedger("guards.sqlite");
    const itemId = (await firstItem(filename)) as string;
    const baseline = await result(filename, itemRead(itemId));
    const foreign = await withRaw(filename, (db) => {
      trap(sideTables)(db);
      return addForeignItem(db);
    });
    for (const read of [reconcile, ageing, itemRead(foreign)])
      await expect(result(filename, read)).rejects.toThrow(/malformed JSON/u);
    expect(await result(filename, itemRead(itemId))).toEqual(baseline);
  });

  it("reads the side tables in the CASE's foreign branch once the guard passes", async () => {
    const filename = await foreignLedger("case.sqlite");
    await withRaw(filename, async (db) => {
      const itemId = addForeignItem(db);
      await insertFxItemAmounts(rawConnection(db), company, [
        { itemId, ...usdRate, grossAccMinor: 90000, netAccMinor: 90000, taxAccMinor: 0 },
      ]);
    });
    await expect(result(filename, reconcile)).resolves.toBeDefined();
    await withRaw(filename, trap(caseOnlyTables));
    await expect(result(filename, reconcile)).rejects.toThrow(/malformed JSON/u);
  });
});

// FX-04 acceptance 8 (F5, D745): over 10,000 accounting-currency open items the reconciliation and
// ageing reads still reach open_items through open_items_reporting and the side tables only by
// primary key; and at run time the CASE never reads a side table for accounting-currency rows:
// with every side table replaced by a view that fails on any read, those reads still succeed.
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { tradeReportingRepository } from "../src/storage/trade-reporting.ts";
import { addForeignItem, withRaw } from "./support/fx-amounts-fixture.ts";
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
// The aliases the reads give the side tables (fx-amounts-reads.ts) and open_items.
// Aggregates range over open_items_reporting; the ageing page walks item ids by keyset, as before.
const aggregateAccess =
  /USING INDEX open_items_reporting \(company_id=\? AND accounting_date<\?\)|USING PRIMARY KEY \(company_id=\? AND item_id>\?\)/u;
const sideTableAccess = /^(?:SEARCH|SCAN) [fxu] /u;
// The reconciliation's final `LEFT JOIN opening o` (a CTE) shares the alias; it joins on account.
const openItemsAccess = /^(?:SEARCH|SCAN) o (?!USING AUTOMATIC COVERING INDEX \(account=\?\))/u;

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

/** The three reads at the §13.6 dates over a read-only handle, each SQL's plan collected. */
async function reads(filename: string, itemId: string) {
  const db = new Database(filename, { readonly: true });
  const plans: Record<string, string[][]> = {};
  let current: string[][] = [];
  const planned = <T>(name: string, read: () => Promise<T>) => {
    current = plans[name] = [];
    return read();
  };
  try {
    const repo = tradeReportingRepository({
      async query(sql, values = []) {
        const plan = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...values) as { detail: string }[];
        current.push(plan.map(({ detail }) => detail));
        return db.prepare(sql).all(...values) as Record<string, unknown>[];
      },
    });
    return {
      reconciliation: await planned("reconciliation", () =>
        repo.tradeReconciliation(company, fxCutoff),
      ),
      ageing: await planned("ageing", () =>
        repo.tradeReport(company, {}, fxCutoff, fxAgeingDate, { limit: 500 }),
      ),
      item: await planned("item", () =>
        repo.tradeReportItem(company, itemId, fxCutoff, fxAgeingDate),
      ),
      plans,
    };
  } finally {
    db.close();
  }
}

/** Swaps every side table for a same-named view whose every column is json('trap'). */
function setTrap(db: Database.Database): void {
  db.pragma("foreign_keys = OFF");
  db.exec("CREATE TABLE trap(t TEXT); INSERT INTO trap VALUES('trap');");
  for (const table of sideTables) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    db.exec(`DROP TABLE ${table}`);
    const select = columns.map(({ name }) => `json(t) ${name}`).join(",");
    db.exec(`CREATE VIEW ${table} AS SELECT ${select} FROM trap`);
  }
}

const firstItem = (filename: string) =>
  withRaw(filename, (db) => db.prepare("SELECT item_id FROM open_items LIMIT 1").pluck().get());

describe("the reads' query plans", () => {
  it("use open_items_reporting and side-table primary keys over 10,000 items", async () => {
    const filename = await foreignLedger("plans.sqlite");
    await withRaw(filename, (db) => addAccountingItems(db, 10_000));
    const { plans, ageing } = await reads(filename, (await firstItem(filename)) as string);
    expect(ageing.items.length).toBeGreaterThan(400);
    // The item read is a primary-key point read, so only the reconciliation and ageing list count.
    const aggregates = [...(plans.reconciliation ?? []), ...(plans.ageing ?? [])].flat();
    const openItems = aggregates.filter((line) => openItemsAccess.test(line));
    expect(openItems.length).toBeGreaterThan(0);
    for (const line of openItems) expect(line).toMatch(aggregateAccess);
    const sideTableLines = Object.values(plans)
      .flat(2)
      .filter((line) => sideTableAccess.test(line));
    expect(sideTableLines.length).toBeGreaterThan(0);
    for (const line of sideTableLines) expect(line).toMatch(/USING PRIMARY KEY \(company_id=\? /u);
    // The source-missing check opens every read: one open_items_reporting range, no scan.
    const [check] = plans.reconciliation ?? [];
    expect(check?.filter((line) => line.startsWith("SCAN"))).toEqual([]);
    expect(check?.filter((line) => openItemsAccess.test(line))).toHaveLength(1);
  });
});

describe("the runtime trap", () => {
  it("never reads a side table for accounting-currency rows; a foreign item trips it", async () => {
    const filename = await foreignLedger("trap.sqlite");
    const itemId = (await firstItem(filename)) as string;
    const { plans: _, ...baseline } = await reads(filename, itemId);
    await withRaw(filename, setTrap);
    const { plans: __, ...trapped } = await reads(filename, itemId);
    expect(trapped).toEqual(baseline);

    await withRaw(filename, (db) => addForeignItem(db));
    await expect(reads(filename, itemId)).rejects.toThrow(/malformed JSON/u);
  });
});

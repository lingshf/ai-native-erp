// PERF-AGE (D871 AC2/AC3): the production projection compared with the pre-035 oracle, value by
// value, on every company of a ledger at every month end, mid month and event-date cutoff.
import assert from "node:assert/strict";
import type Database from "better-sqlite3";
import { projection } from "../../src/storage/trade-reporting-projection.ts";
import { cachedMonthBalances, recomputedMonthBalances } from "./open-item-month-balances.ts";
import { oracleProjection } from "./trade-projection-oracle.ts";

type Projection = typeof projection;
// PERF-AGE-2 (D897): "once" is the aggregate shape behind the read-once barrier (report totals,
// ageing and the home list), compared like the plain aggregate shape GL reconciliation reads.
type Shape = "detail" | "aggregate" | "once";
const columns = {
  detail:
    "company_id,item_id,balance_gross,balance_net,balance_tax,historical_revision,bucket,balance_acc",
  aggregate: "company_id,item_id,balance_gross,bucket,balance_acc",
};

const monthEnd = (month: string) => {
  const [year, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10);
};
const nextMonth = (month: string) =>
  new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 1))
    .toISOString()
    .slice(0, 7);

/** Month ends, the 15th and every event date from the first item through the last event. */
export function parityCutoffs(db: Database.Database): string[] {
  const dates = db
    .prepare(
      `SELECT accounting_date FROM open_items UNION SELECT accounting_date FROM settlements
       UNION SELECT accounting_date FROM trade_actions ORDER BY 1`,
    )
    .pluck()
    .all() as string[];
  if (!dates.length) return [];
  const cutoffs = new Set([...dates, "9999-12-31"]);
  const last = (dates.at(-1) as string).slice(0, 7);
  for (let month = (dates[0] as string).slice(0, 7); month <= last; month = nextMonth(month)) {
    cutoffs.add(`${month}-15`);
    cutoffs.add(monthEnd(month));
  }
  return [...cutoffs].sort();
}

function read(
  db: Database.Database,
  build: Projection,
  company: string,
  cutoff: string,
  shape: Shape,
) {
  const ageingDate = cutoff === "9999-12-31" ? "2030-01-01" : cutoff;
  const detail = shape === "detail";
  const { sql, values } = build(company, {}, cutoff, ageingDate, {
    detail,
    once: shape === "once",
  });
  const selected = detail ? columns.detail : columns.aggregate;
  return db
    .prepare(`${sql} SELECT ${selected} FROM aged ORDER BY company_id,item_id`)
    .all(...values);
}

/**
 * Asserts the cache equals its TypeScript recompute, every item has its opening row, and the
 * production projection equals the oracle in both shapes at every cutoff. Returns the comparisons.
 */
export function expectOracleParity(db: Database.Database): number {
  assert.deepEqual(cachedMonthBalances(db), recomputedMonthBalances(db));
  const missing = db
    .prepare(
      `SELECT item_id FROM open_items o WHERE NOT EXISTS (SELECT 1 FROM open_item_month_balances b
       WHERE b.company_id=o.company_id AND b.item_id=o.item_id AND b.month=substr(o.accounting_date,1,7))`,
    )
    .pluck()
    .all();
  assert.deepEqual(missing, [], "items without an opening month row");
  const companies = db
    .prepare("SELECT DISTINCT company_id FROM open_items ORDER BY 1")
    .pluck()
    .all() as string[];
  let compared = 0;
  for (const company of companies)
    for (const cutoff of parityCutoffs(db))
      for (const shape of ["detail", "aggregate", "once"] as const) {
        const expected = read(db, oracleProjection, company, cutoff, shape);
        assert.deepEqual(
          read(db, projection, company, cutoff, shape),
          expected,
          `${company} ${cutoff} ${shape}`,
        );
        compared += expected.length;
      }
  return compared;
}

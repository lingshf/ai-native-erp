// PERF-AGE-2 (D897 ③): the home list's open-item read as it was before PERF-AGE-2 (main 60e0d27),
// kept only as the comparison implementation for tests: one statement over the materialized
// projection. Production reads its totals in one grouped pass and ranks only the candidates due
// by each top's threshold (src/storage/insights-reads.ts).
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import type { InsightOverdueTotal } from "@erp/core/application";
import { insightsRepository } from "../../src/storage/insights-reads.ts";
import { integer, text } from "../../src/storage/trade-reporting-rows.ts";
import type { Connection, Row } from "../../src/storage/types.ts";
import { parityCutoffs } from "./trade-ageing-parity.ts";
import { oracleProjection } from "./trade-projection-oracle.ts";

const openItemsSql = (sql: string) => `${sql},
  all_items AS MATERIALIZED (SELECT item_id,side,kind,currency,bucket,days,balance_gross FROM aged),
  open AS (SELECT * FROM all_items WHERE balance_gross>0),
  overdue AS (SELECT side,currency,count(*) n,sum(balance_gross) amount FROM open
    WHERE kind='invoice' AND bucket<>'notDue' GROUP BY side,currency),
  ranked AS MATERIALIZED (SELECT * FROM (SELECT item_id,side,currency,balance_gross,
      row_number() OVER (PARTITION BY side,currency ORDER BY days DESC,balance_gross DESC,item_id) rank
    FROM open WHERE kind='invoice' AND bucket<>'notDue') WHERE rank<=?)
  SELECT 'overdue' part,v.side,v.currency,c.scale,v.n,v.amount,r.item_id,s.external_no,o.party_id,
    o.due_date,r.balance_gross
  FROM overdue v JOIN currencies c ON c.company_id=? AND c.code=v.currency
  JOIN ranked r ON r.side=v.side AND r.currency=v.currency
  JOIN open_items o ON o.company_id=? AND o.item_id=r.item_id
  JOIN trade_item_sources s ON s.company_id=? AND s.item_id=r.item_id
  UNION ALL
  SELECT 'foreign',NULL,v.currency,c.scale,count(*),
    sum(CASE WHEN v.side='AR' THEN 1 ELSE -1 END*CASE WHEN v.kind='invoice' THEN 1 ELSE -1 END
      *v.balance_gross),NULL,NULL,NULL,NULL,NULL
  FROM open v JOIN currencies c ON c.company_id=? AND c.code=v.currency
  WHERE v.currency<>(SELECT currency FROM ledger_companies WHERE company_id=?)
  GROUP BY v.currency
  ORDER BY 1,2,3,10,11 DESC,7`;

const total = (row: Row) => ({
  currency: text(row.currency),
  scale: integer(row.scale),
  count: integer(row.n),
  amountMinor: integer(row.amount),
});

function oracleInsights(
  db: Database.Database,
  company: string,
  cutoff: string,
  ageing: string,
  limit: number,
) {
  const p = oracleProjection(company, {}, cutoff, ageing, { detail: false });
  const rows = db
    .prepare(openItemsSql(p.sql))
    .all(...p.values, limit, company, company, company, company, company) as Row[];
  const overdue = new Map<
    string,
    InsightOverdueTotal & { top: InsightOverdueTotal["top"][number][] }
  >();
  for (const row of rows.filter((entry) => entry.part === "overdue")) {
    const key = `${text(row.side)}:${text(row.currency)}`;
    const entry = overdue.get(key) ?? { ...total(row), side: text(row.side) as "AR", top: [] };
    overdue.set(key, entry);
    entry.top.push({
      documentId: text(row.item_id),
      number: text(row.external_no),
      party: text(row.party_id),
      dueDate: text(row.due_date),
      amountMinor: integer(row.balance_gross),
    });
  }
  const foreign = rows.filter((row) => row.part === "foreign").map(total);
  return { overdue: [...overdue.values()], foreign };
}

/**
 * Asserts the home list's open items equal the oracle's, value by value and in order, for every
 * company and parity cutoff (ageing at the cutoff and at a later date) and top limits 0, 1, 2 and 5.
 * Returns the number of comparisons.
 */
export async function expectInsightsParity(filename: string): Promise<number> {
  const raw = new Database(filename, { readonly: true });
  try {
    const db = {
      async query(sql: string, values: readonly unknown[] = []) {
        return raw.prepare(sql).all(...values) as Row[];
      },
    } as Pick<Connection, "query">;
    const companies = raw
      .prepare("SELECT DISTINCT company_id FROM open_items ORDER BY 1")
      .pluck()
      .all() as string[];
    let compared = 0;
    for (const company of companies)
      for (const cutoff of parityCutoffs(raw))
        for (const ageing of new Set([
          cutoff === "9999-12-31" ? "2030-01-01" : cutoff,
          "2030-01-01",
        ]))
          for (const limit of [0, 1, 2, 5]) {
            const actual = await insightsRepository(db).insightOpenItems(
              company,
              cutoff,
              ageing,
              limit,
            );
            const label = `${company} ${cutoff} ${ageing} ${limit}`;
            assert.deepEqual(actual, oracleInsights(raw, company, cutoff, ageing, limit), label);
            compared += 1;
          }
    return compared;
  } finally {
    raw.close();
  }
}

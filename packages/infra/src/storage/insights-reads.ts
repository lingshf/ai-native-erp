import type {
  InsightCurrencyTotal,
  InsightOverdueTotal,
  InsightSide,
  InsightsRepository,
} from "@erp/core/application";
import { projection } from "./trade-reporting-projection.ts";
import { integer, text } from "./trade-reporting-rows.ts";
import type { Connection, Row } from "./types.ts";

// AI-05 (D839): the home list's read-only queries. Overdue and foreign open figures reuse the trade
// report's projection (same cutoff, ageing date and balances), so they reconcile with that report,
// in one pass: the balances are materialized once (filtering inside would make SQLite compute each
// balance twice), then the positive ones are summed per side and currency and
// ranked by ageing days (the due date's order, no join), and only the top rows read their number,
// party and due date. Only transaction-currency balances are read, never the fx accounting-currency
// side, so the report's fx source check does not apply. Each currency's scale comes from the
// company's own currencies table. No migration.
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

const total = (row: Row): InsightCurrencyTotal => ({
  currency: text(row.currency),
  scale: integer(row.scale),
  count: integer(row.n),
  amountMinor: integer(row.amount),
});

function overdueTotals(rows: readonly Row[]): InsightOverdueTotal[] {
  const totals = new Map<
    string,
    InsightOverdueTotal & { top: InsightOverdueTotal["top"][number][] }
  >();
  for (const row of rows) {
    const key = `${text(row.side)}:${text(row.currency)}`;
    const entry = totals.get(key) ?? {
      ...total(row),
      side: text(row.side) as InsightSide,
      top: [],
    };
    totals.set(key, entry);
    entry.top.push({
      documentId: text(row.item_id),
      number: text(row.external_no),
      party: text(row.party_id),
      dueDate: text(row.due_date),
      amountMinor: integer(row.balance_gross),
    });
  }
  return [...totals.values()];
}

export function insightsRepository(db: Pick<Connection, "query">): InsightsRepository {
  return {
    async insightOpenItems(company, cutoff, ageingDate, limit) {
      const p = projection(company, {}, cutoff, ageingDate, { detail: false });
      const rows = await db.query(openItemsSql(p.sql), [
        ...p.values,
        limit,
        company,
        company,
        company,
        company,
        company,
      ]);
      return {
        overdue: overdueTotals(rows.filter((row) => row.part === "overdue")),
        foreign: rows.filter((row) => row.part === "foreign").map(total),
      };
    },
    async insightZeroCostProducts(company) {
      const rows = await db.query(
        `SELECT count(DISTINCT product_id) n FROM inventory_layers
        WHERE company_id=? AND remaining_quantity_micros>0 AND remaining_cost_minor=0`,
        [company],
      );
      return integer(rows[0]?.n ?? 0);
    },
  };
}

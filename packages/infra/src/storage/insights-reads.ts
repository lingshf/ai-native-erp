import type {
  InsightCurrencyTotal,
  InsightOverdueTotal,
  InsightSide,
  InsightsRepository,
} from "@erp/core/application";
import { projection } from "./trade-reporting-projection.ts";
import { integer, text } from "./trade-reporting-rows.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;
type Group = Row & { side: string; currency: string; threshold: string | null };

// AI-05 (D839): the home list's read-only queries. Overdue and foreign open figures reuse the trade
// report's projection (same cutoff, ageing date and balances), so they reconcile with that report.
// Only transaction-currency balances are read, never the fx accounting-currency side, so the
// report's fx source check does not apply. Each currency's scale comes from the company's own
// currencies table. No migration.
//
// PERF-AGE-2: one pass sums the positive balances per side, currency and due date. That gives each
// side and currency's overdue and foreign totals, and the due date of its `limit`-th oldest overdue
// invoice (`threshold`; the ageing date is fixed, so ageing days descending is due date ascending).
// The top rows can only be due by then, so a second read ranks just those candidates.
const groupsSql = (sql: string) => `${sql},
  dated AS (SELECT side,currency,due_date,sum(kind='invoice' AND days>0) n,
      sum(CASE WHEN kind='invoice' AND days>0 THEN balance_gross ELSE 0 END) amount,count(*) open_n,
      sum(CASE WHEN kind='invoice' THEN balance_gross ELSE -balance_gross END) signed
    FROM aged WHERE balance_gross>0 GROUP BY side,currency,due_date),
  running AS (SELECT *,sum(n) OVER (PARTITION BY side,currency ORDER BY due_date
      ROWS UNBOUNDED PRECEDING)-n earlier FROM dated)
  SELECT r.side,r.currency,c.scale,
    r.currency<>(SELECT currency FROM ledger_companies WHERE company_id=?) is_foreign,
    sum(r.n) n,sum(r.amount) amount,sum(r.open_n) open_n,sum(r.signed) signed,
    max(CASE WHEN r.n>0 AND r.earlier<? THEN r.due_date END) threshold
  FROM running r JOIN currencies c ON c.company_id=? AND c.code=r.currency
  GROUP BY r.side,r.currency ORDER BY r.side,r.currency`;

const topSql = (sql: string) => `${sql}
  SELECT r.side,r.currency,r.item_id,s.external_no,o.party_id,o.due_date,r.balance_gross
  FROM (SELECT item_id,side,currency,balance_gross,row_number() OVER (PARTITION BY side,currency
      ORDER BY due_date,balance_gross DESC,item_id) rank
    FROM aged WHERE balance_gross>0 AND kind='invoice' AND days>0) r
  JOIN open_items o ON o.company_id=? AND o.item_id=r.item_id
  JOIN trade_item_sources s ON s.company_id=? AND s.item_id=r.item_id
  WHERE r.rank<=? ORDER BY r.side,r.currency,o.due_date,r.balance_gross DESC,r.item_id`;

/**
 * The candidates: each group's items due by its threshold. Every status is listed (the open_items
 * CHECK of migration 012) so the due-date range runs on open_items_due_page, not a full scan.
 */
function candidates(groups: readonly Group[]) {
  const dates = groups.map((group) => group.threshold as string);
  return {
    where: `AND o.status IN ('open','settled','cancelled') AND o.due_date<=? AND (${groups
      .map(() => "(o.side=? AND o.currency=? AND o.due_date<=?)")
      .join(" OR ")})`,
    whereValues: [
      [...dates].sort().at(-1) as string,
      ...groups.flatMap((group) => [group.side, group.currency, group.threshold as string]),
    ],
  };
}

const total = (row: Row, count: unknown, amount: unknown): InsightCurrencyTotal => ({
  currency: text(row.currency),
  scale: integer(row.scale),
  count: integer(count),
  amountMinor: integer(amount),
});

async function overdueTotals(
  db: Db,
  args: { company: string; cutoff: string; ageingDate: string; limit: number },
  groups: readonly Group[],
): Promise<InsightOverdueTotal[]> {
  if (groups.length === 0) return [];
  const { company, cutoff, ageingDate, limit } = args;
  const p = projection(company, {}, cutoff, ageingDate, {
    detail: false,
    once: true,
    ...candidates(groups),
  });
  const rows = await db.query(topSql(p.sql), [...p.values, company, company, limit]);
  return groups.map((group) => ({
    ...total(group, group.n, group.amount),
    side: text(group.side) as InsightSide,
    top: rows
      .filter((row) => row.side === group.side && row.currency === group.currency)
      .map((row) => ({
        documentId: text(row.item_id),
        number: text(row.external_no),
        party: text(row.party_id),
        dueDate: text(row.due_date),
        amountMinor: integer(row.balance_gross),
      })),
  }));
}

/** Per foreign currency, the open count and AR-positive signed balance over both sides. */
function foreignTotals(groups: readonly Group[]): InsightCurrencyTotal[] {
  const totals = new Map<string, { row: Group; count: number; amount: number }>();
  for (const group of groups.filter((row) => integer(row.is_foreign ?? 0) === 1)) {
    const entry = totals.get(group.currency) ?? { row: group, count: 0, amount: 0 };
    entry.count += integer(group.open_n);
    entry.amount += (group.side === "AR" ? 1 : -1) * integer(group.signed);
    totals.set(group.currency, entry);
  }
  return [...totals.values()]
    .sort((a, b) => (a.row.currency < b.row.currency ? -1 : 1))
    .map((entry) => total(entry.row, entry.count, entry.amount));
}

export function insightsRepository(db: Db): InsightsRepository {
  return {
    async insightOpenItems(company, cutoff, ageingDate, limit) {
      const p = projection(company, {}, cutoff, ageingDate, { detail: false, once: true });
      const groups = (await db.query(groupsSql(p.sql), [
        ...p.values,
        company,
        limit,
        company,
      ])) as Group[];
      // With no top rows (limit < 1) no group has a threshold and none is listed, as before.
      const overdue = groups.filter((group) => integer(group.n) > 0 && group.threshold !== null);
      return {
        overdue: await overdueTotals(db, { company, cutoff, ageingDate, limit }, overdue),
        foreign: foreignTotals(groups),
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

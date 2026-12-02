import type { InsightCurrencyTotal, InsightsRepository } from "@erp/core/application";
import { assertFxItemSources } from "./fx-amounts-reads.ts";
import { projection } from "./trade-reporting-projection.ts";
import { integer, text } from "./trade-reporting-rows.ts";
import type { Connection, Row } from "./types.ts";

// AI-05 (D839): the home list's read-only queries. Overdue and foreign open figures reuse the trade
// report's projection (same cutoff, ageing date and balances), so they reconcile with that report.
// Each currency's scale comes from the company's own currencies table. No migration.
const scaled = "JOIN currencies c ON c.company_id=? AND c.code=a.currency";
const total = (row: Row): InsightCurrencyTotal => ({
  currency: text(row.currency),
  scale: integer(row.scale),
  count: integer(row.n),
  amountMinor: integer(row.amount),
});

export function insightsRepository(db: Pick<Connection, "query">): InsightsRepository {
  return {
    async insightOverdue(company, side, cutoff, ageingDate) {
      await assertFxItemSources(db, company, cutoff, { side });
      const p = projection(company, { side }, cutoff, ageingDate, { detail: false });
      const rows = await db.query(
        `${p.sql} SELECT a.currency,c.scale,count(*) n,sum(a.balance_gross) amount FROM aged a ${scaled}
        WHERE a.kind='invoice' AND a.bucket<>'notDue' AND a.balance_gross>0 GROUP BY a.currency`,
        [...p.values, company],
      );
      return rows.map(total);
    },
    async insightOverdueTop(company, side, currency, cutoff, ageingDate, limit) {
      const p = projection(company, { side }, cutoff, ageingDate, {
        detail: true,
        where: "AND o.currency=? AND o.due_date<? AND s.kind='invoice'",
        whereValues: [currency, ageingDate],
      });
      const rows = await db.query(
        `${p.sql} SELECT item_id,external_no,party_id,due_date,balance_gross FROM aged
        WHERE balance_gross>0 ORDER BY due_date,balance_gross DESC,item_id LIMIT ?`,
        [...p.values, limit],
      );
      return rows.map((row) => ({
        documentId: text(row.item_id),
        number: text(row.external_no),
        party: text(row.party_id),
        dueDate: text(row.due_date),
        amountMinor: integer(row.balance_gross),
      }));
    },
    async insightZeroCostProducts(company) {
      const rows = await db.query(
        `SELECT count(DISTINCT product_id) n FROM inventory_layers
        WHERE company_id=? AND remaining_quantity_micros>0 AND remaining_cost_minor=0`,
        [company],
      );
      return integer(rows[0]?.n ?? 0);
    },
    async insightForeignOpen(company, cutoff, ageingDate) {
      await assertFxItemSources(db, company, cutoff, {});
      const p = projection(company, {}, cutoff, ageingDate, { detail: false });
      // Invoices add, credits and advances subtract; AR adds, AP subtracts.
      const rows = await db.query(
        `${p.sql} SELECT a.currency,c.scale,count(*) n,
        sum(CASE WHEN a.side='AR' THEN 1 ELSE -1 END*CASE WHEN a.kind='invoice' THEN 1 ELSE -1 END
          *a.balance_gross) amount
        FROM aged a ${scaled} WHERE a.balance_gross>0
          AND a.currency<>(SELECT currency FROM ledger_companies WHERE company_id=?)
        GROUP BY a.currency`,
        [...p.values, company, company],
      );
      return rows.map(total);
    },
  };
}

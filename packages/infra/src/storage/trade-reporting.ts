import type { TradeReportingRepository } from "@erp/core/application";
import { assertFxItemSources } from "./fx-amounts-reads.ts";
import { projection } from "./trade-reporting-projection.ts";
import { tradeReconciliationRepository } from "./trade-reporting-reconciliation.ts";
import { ageing, integer, item } from "./trade-reporting-rows.ts";
import type { Connection } from "./types.ts";

export function tradeReportingRepository(db: Pick<Connection, "query">): TradeReportingRepository {
  return {
    async tradeReportStamp(company) {
      const row = (
        await db.query(
          `SELECT
        (SELECT coalesce(max(sequence),0) FROM journal_entries WHERE company_id=?) journals,
        (SELECT coalesce(max(sequence),0) FROM trade_actions WHERE company_id=?) actions,
        (SELECT count(*) FROM settlements WHERE company_id=?) settlements`,
          [company, company, company],
        )
      )[0];
      return [row.journals, row.actions, row.settlements].map(integer).join(":");
    },
    async tradeReport(company, scope, cutoff, ageingDate, query) {
      // The whole scope, not just this page: the totals cover all of it.
      await assertFxItemSources(db, company, cutoff, scope);
      const page = projection(company, scope, cutoff, ageingDate, {
        detail: true,
        where: "AND o.item_id>?",
        whereValues: [query.cursor ?? ""],
      });
      const rows = await db.query(
        `${page.sql} SELECT * FROM aged WHERE balance_gross>0 ORDER BY item_id LIMIT ?`,
        [...page.values, query.limit + 1],
      );
      const p = projection(company, scope, cutoff, ageingDate, { detail: false });
      // D778: one row per currency in scope; the service orders them and adds the empty
      // accounting-currency group.
      const totals = await db.query(
        `${p.sql} SELECT currency,
        coalesce(sum(CASE WHEN kind='invoice' THEN balance_gross ELSE 0 END),0) invoiceGrossMinor,
        coalesce(sum(CASE WHEN bucket='notDue' THEN balance_gross ELSE 0 END),0) notDue,
        coalesce(sum(CASE WHEN bucket='overdue1_30' THEN balance_gross ELSE 0 END),0) overdue1_30,
        coalesce(sum(CASE WHEN bucket='overdue31_60' THEN balance_gross ELSE 0 END),0) overdue31_60,
        coalesce(sum(CASE WHEN bucket='overdue61_90' THEN balance_gross ELSE 0 END),0) overdue61_90,
        coalesce(sum(CASE WHEN bucket='overdue91Plus' THEN balance_gross ELSE 0 END),0) overdue91Plus,
        coalesce(sum(CASE WHEN kind='credit' THEN balance_gross ELSE 0 END),0) creditGrossMinor,
        coalesce(sum(CASE WHEN kind='advance' THEN balance_gross ELSE 0 END),0) advanceGrossMinor,
        coalesce(sum(balance_acc),0) accGrossMinor
        FROM (SELECT currency,kind,bucket,sum(balance_gross) balance_gross,sum(CASE WHEN balance_gross>0 THEN balance_acc ELSE 0 END) balance_acc
          FROM aged GROUP BY currency,kind,bucket)
        GROUP BY currency ORDER BY currency`,
        p.values,
      );
      const items = rows.slice(0, query.limit).map(item);
      return {
        items,
        nextCursor: rows.length > query.limit ? (items.at(-1)?.documentId ?? null) : null,
        totals: totals.map(ageing),
      };
    },
    async tradeReportItem(company, id, cutoff, ageingDate) {
      await assertFxItemSources(db, company, cutoff, { itemId: id });
      const p = projection(company, {}, cutoff, ageingDate, {
        detail: true,
        where: "AND o.item_id=?",
        whereValues: [id],
      });
      const row = (await db.query(`${p.sql} SELECT * FROM aged`, p.values))[0];
      return row ? item(row) : null;
    },
    // Spread last so tradeReconciliation keeps its original position as the fourth key.
    ...tradeReconciliationRepository(db),
  };
}

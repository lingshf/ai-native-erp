import type { TradeReportingRepository } from "@erp/core/application";
import { assertFxItemSources, assertFxSourcesCounted } from "./fx-amounts-reads.ts";
import { projection } from "./trade-reporting-projection.ts";
import { ageingTotalsSql, tradeAgeingRepository } from "./trade-reporting-ageing.ts";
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
      const page = projection(company, scope, cutoff, ageingDate, {
        detail: true,
        where: "AND o.item_id>?",
        whereValues: [query.cursor ?? ""],
      });
      const rows = await db.query(
        `${page.sql} SELECT * FROM aged WHERE balance_gross>0 ORDER BY item_id LIMIT ?`,
        [...page.values, query.limit + 1],
      );
      const p = projection(company, scope, cutoff, ageingDate, { detail: false, totals: true });
      const totals = await db.query(`${p.sql} ${ageingTotalsSql("aged")}`, p.values);
      // The whole scope, not just this page: the totals cover all of it (D874).
      await assertFxSourcesCounted(db, totals, company, cutoff, scope);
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
    ...tradeAgeingRepository(db),
  };
}

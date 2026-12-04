import type { TradeOverdueItem, TradeReportingRepository } from "@erp/core/application";
import { assertFxSourcesCounted } from "./fx-amounts-reads.ts";
import { projection } from "./trade-reporting-projection.ts";
import { ageing, integer, text } from "./trade-reporting-rows.ts";
import type { Connection, Row } from "./types.ts";

/**
 * D778: one row per currency of the `aged` rows in `source`; the service orders them and adds the
 * empty accounting-currency group. `fx_missing` feeds {@link assertFxSourcesCounted} (D874). Shared by the open-items report and the AI-06 ageing read.
 */
export const ageingTotalsSql = (source: string) => `SELECT currency,
        coalesce(sum(CASE WHEN kind='invoice' THEN balance_gross ELSE 0 END),0) invoiceGrossMinor,
        coalesce(sum(CASE WHEN bucket='notDue' THEN balance_gross ELSE 0 END),0) notDue,
        coalesce(sum(CASE WHEN bucket='overdue1_30' THEN balance_gross ELSE 0 END),0) overdue1_30,
        coalesce(sum(CASE WHEN bucket='overdue31_60' THEN balance_gross ELSE 0 END),0) overdue31_60,
        coalesce(sum(CASE WHEN bucket='overdue61_90' THEN balance_gross ELSE 0 END),0) overdue61_90,
        coalesce(sum(CASE WHEN bucket='overdue91Plus' THEN balance_gross ELSE 0 END),0) overdue91Plus,
        coalesce(sum(CASE WHEN kind='credit' THEN balance_gross ELSE 0 END),0) creditGrossMinor,
        coalesce(sum(CASE WHEN kind='advance' THEN balance_gross ELSE 0 END),0) advanceGrossMinor,
        coalesce(sum(balance_acc),0) accGrossMinor,sum(fx_missing) fx_missing
        FROM (SELECT currency,kind,bucket,sum(balance_gross) balance_gross,sum(CASE WHEN balance_gross>0 THEN balance_acc ELSE 0 END) balance_acc,
            sum(fx_missing) fx_missing
          FROM ${source} GROUP BY currency,kind,bucket)
        GROUP BY currency ORDER BY currency`;

function overdue(row: Row): TradeOverdueItem {
  return {
    currency: text(row.currency),
    remainingGrossMinor: integer(row.balance_gross),
    dueDate: text(row.due_date),
    overdueDays: integer(row.days),
    ageingBucket: text(row.bucket) as TradeOverdueItem["ageingBucket"],
  };
}

/**
 * AI-06 (D864): the aged rows are built once (MATERIALIZED) and read twice, so the context costs
 * one report-totals pass; only the top overdue invoices join back for their due dates.
 */
export function tradeAgeingRepository(
  db: Pick<Connection, "query">,
): Pick<TradeReportingRepository, "tradeAgeing"> {
  return {
    async tradeAgeing(company, scope, cutoff, ageingDate, overdueLimit) {
      const p = projection(company, scope, cutoff, ageingDate, { detail: false, totals: true });
      const rows = await db.query(
        `${p.sql}, all_items AS MATERIALIZED (SELECT item_id,currency,kind,bucket,days,
            balance_gross,balance_acc,fx_missing FROM aged),
          ranked AS (SELECT item_id,currency,bucket,days,balance_gross FROM all_items
            WHERE kind='invoice' AND balance_gross>0 AND days>0 ORDER BY days DESC,item_id LIMIT ?)
        SELECT 'total' part,t.*,NULL item_id,NULL due_date,NULL days,NULL bucket,NULL balance_gross
          FROM (${ageingTotalsSql("all_items")}) t
        UNION ALL
        SELECT 'overdue',r.currency,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
          NULL,r.item_id,o.due_date,r.days,r.bucket,r.balance_gross
          FROM ranked r JOIN open_items o ON o.company_id=? AND o.item_id=r.item_id`,
        [...p.values, overdueLimit, company],
      );
      await assertFxSourcesCounted(db, rows, company, cutoff, scope);
      return {
        totals: rows.filter((row) => row.part === "total").map(ageing),
        overdue: rows
          .filter((row) => row.part === "overdue")
          .sort(
            (a, b) =>
              integer(b.days) - integer(a.days) || (text(a.item_id) < text(b.item_id) ? -1 : 1),
          )
          .map(overdue),
      };
    },
  };
}

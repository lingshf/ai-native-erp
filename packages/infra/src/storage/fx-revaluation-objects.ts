// FX-11 (fx design §7.1, §7.3, §7.4): one set-based scan of the foreign items open at D. Each
// per-item sum is a derived table aggregated once and grouped by item, then joined to the items,
// so the cost is one pass over each side table instead of a correlated lookup per item. The
// amounts are those of the aged projection (`trade-reporting-projection.ts`) and `fxBalanceSql`.
import type { FxRevaluationItemRow, FxRevaluationItemScan } from "@erp/core/application";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

const ITEM_SCAN_SQL = `WITH
  -- the arguments, bound once: company, its accounting currency and D
  arg AS (SELECT company_id company,currency,? date FROM ledger_companies WHERE company_id=?),
  -- foreign items booked up to D with their kind and H₀ (null when missing), read in item order;
  -- open_items' foreign key on trade_item_sources makes the inner join keep every item
  booked AS (SELECT o.item_id,o.currency,o.side,o.control_account,o.gross_minor,s.kind,
      f.gross_acc_minor held,f.item_id IS NULL missing
    FROM arg CROSS JOIN trade_item_sources s
      JOIN open_items o ON o.company_id=s.company_id AND o.item_id=s.item_id
      LEFT JOIN fx_item_amounts f ON f.company_id=s.company_id AND f.item_id=s.item_id
    WHERE s.company_id=arg.company AND o.accounting_date<=arg.date AND o.currency<>arg.currency),
  -- settlements per item: gross applied and H consumed up to D, and whether any is dated after D
  paid AS (SELECT p.item_id,sum(CASE WHEN p.accounting_date<=arg.date THEN p.applied_gross_minor END) gross,
      sum(CASE WHEN p.accounting_date<=arg.date THEN x.hist_acc_minor END) hist,max(p.accounting_date>arg.date) later
    FROM arg CROSS JOIN settlements p LEFT JOIN fx_settlement_amounts x ON x.company_id=p.company_id
      AND x.settlement_id=p.settlement_id AND x.item_id=p.item_id
    WHERE p.company_id=arg.company GROUP BY p.item_id),
  -- actions per item: H consumed up to D, and whether any is dated after D
  acted AS (SELECT i.item_id,sum(CASE WHEN a.accounting_date<=arg.date THEN x.hist_acc_minor END) hist,
      max(a.accounting_date>arg.date) later
    FROM arg CROSS JOIN trade_action_items i JOIN trade_actions a ON a.company_id=i.company_id AND a.action_id=i.action_id
      LEFT JOIN fx_action_item_amounts x ON x.company_id=i.company_id AND x.action_id=i.action_id
        AND x.item_id=i.item_id
    WHERE i.company_id=arg.company GROUP BY i.item_id),
  -- remaining gross removed by action changes up to D, per item the change was made on
  changed AS (SELECT i.item_id,sum(json_extract(a.record,c.fullkey||'.before.remainingGross')
      -json_extract(a.record,c.fullkey||'.after.remainingGross')) gross
    FROM arg CROSS JOIN trade_actions a,json_each(a.record,'$.receipt.changes') c
      JOIN trade_action_items i ON i.company_id=a.company_id AND i.action_id=a.action_id
        AND i.item_id=json_extract(a.record,c.fullkey||'.before.itemId')
    WHERE a.company_id=arg.company AND a.accounting_date<=arg.date GROUP BY i.item_id),
  -- U effective up to D per item: the U balances less the U entries dated after D
  unrealized AS (SELECT item_id,sum(amount) amount FROM (
      SELECT b.item_id,b.amount_acc_minor amount FROM arg CROSS JOIN fx_unrealized_balances b
      WHERE b.company_id=arg.company
      UNION ALL SELECT u.item_id,-u.amount_acc_minor FROM arg CROSS JOIN fx_unrealized_entries u
      WHERE u.company_id=arg.company AND u.effective_date>arg.date)
    GROUP BY item_id),
  -- original-currency and accounting-currency balances of every sourced item at D, with its
  -- control segments that keep an original-currency remaining, in dimension-key order
  balanced AS (SELECT b.*,b.gross_minor-coalesce(p.gross,0)-coalesce(c.gross,0) balance_gross,
      b.held-coalesce(p.hist,0)-coalesce(a.hist,0)+coalesce(u.amount,0) balance_acc,
      coalesce(p.later,0) OR coalesce(a.later,0) later,
      (SELECT json_group_array(json_array(s.dimension_key,s.remaining_gross_minor)
          ORDER BY s.dimension_key)
        FROM trade_control_segments s WHERE s.company_id=arg.company AND s.item_id=b.item_id
          AND s.remaining_gross_minor>0) segments
    FROM arg CROSS JOIN booked b LEFT JOIN paid p ON p.item_id=b.item_id LEFT JOIN acted a ON a.item_id=b.item_id
      LEFT JOIN changed c ON c.item_id=b.item_id LEFT JOIN unrealized u ON u.item_id=b.item_id)
SELECT item_id,currency,side,kind,control_account,balance_gross,balance_acc,segments,later,missing,
    balance_gross<>0 open FROM balanced WHERE missing OR balance_gross<>0
  ORDER BY item_id`;

const segmentsOf = (list: unknown) =>
  (JSON.parse(String(list)) as [string, number][]).map(([dimensionKey, remainingMinor]) => ({
    dimensionKey,
    remainingMinor,
  }));

const itemRow = (row: Row): FxRevaluationItemRow => ({
  itemId: String(row.item_id),
  currency: String(row.currency),
  side: row.side as FxRevaluationItemRow["side"],
  kind: row.kind as FxRevaluationItemRow["kind"],
  controlAccount: String(row.control_account),
  balanceTxnMinor: Number(row.balance_gross),
  balanceAccMinor: Number(row.balance_acc),
  segments: segmentsOf(row.segments),
});

/** Open items, those of them with later activity, and the items booked without H₀; ascending. */
export async function fxRevaluationItemScan(
  db: Db,
  company: string,
  date: string,
): Promise<FxRevaluationItemScan> {
  const rows = await db.query(ITEM_SCAN_SQL, [date, company]);
  const open = rows.filter((row) => row.open);
  return {
    items: open.filter((row) => !row.missing).map(itemRow),
    later: open.filter((row) => row.later).map((row) => String(row.item_id)),
    // Sorted as the source check sorts them (fx-amounts-reads.ts), not by SQLite collation.
    missingSources: rows
      .filter((row) => row.missing)
      .map((row) => String(row.item_id))
      .sort(),
  };
}

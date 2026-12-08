import type {
  TradeDocumentRepository,
  TradeOrderListFilter,
  TradeOrderListSummaryRow,
} from "@erp/core/application";
import { tradeOrderGroupedRows } from "./trade-document-order-page.ts";
import { int, str } from "./trade-document-rows.ts";
import { exactMinor } from "./trade-invoice-list-summary.ts";
import type { Connection, Row } from "./types.ts";

const statuses = ["none", "partial", "full"] as const;
const statusSums = statuses
  .map(
    (status) =>
      `sum(invoicing='${status}') ${status}_count,` +
      `sum(CASE WHEN invoicing='${status}' THEN gross_minor ELSE 0 END) ${status}_gross`,
  )
  .join(",");

/**
 * AI-19 (D1026): the order list under `filter` grouped by side and currency in ONE statement. The
 * inner select is the list page's own statement without cursor, order or limit (same FROM, same
 * indexes, one row per order with its stored status and AI mark), so the summary and the list can
 * never disagree on which orders a filter keeps.
 */
export function tradeOrderListSummaryStatement(
  company: string,
  filter: TradeOrderListFilter,
): { readonly sql: string; readonly values: readonly (string | number)[] } {
  const orders = tradeOrderGroupedRows(company, filter);
  const sql = `SELECT side,currency,count(*) order_count,sum(ai_filled) ai_filled_count,
  sum(line_count) line_count,sum(net_minor) net,sum(tax_minor) tax,sum(gross_minor) gross,
  ${statusSums}
FROM (${orders.sql})
GROUP BY side,currency ORDER BY side,currency`;
  return { sql, values: orders.values };
}

function summaryRow(row: Row): TradeOrderListSummaryRow {
  return {
    side: str(row.side) as TradeOrderListSummaryRow["side"],
    currency: str(row.currency),
    orderCount: int(row.order_count),
    aiFilledCount: int(row.ai_filled_count),
    lineCount: int(row.line_count),
    netMinor: exactMinor(row.net),
    taxMinor: exactMinor(row.tax),
    grossMinor: exactMinor(row.gross),
    noneCount: int(row.none_count),
    partialCount: int(row.partial_count),
    fullCount: int(row.full_count),
    noneGrossMinor: exactMinor(row.none_gross),
    partialGrossMinor: exactMinor(row.partial_gross),
    fullGrossMinor: exactMinor(row.full_gross),
  };
}

export function tradeOrderListSummaries(
  db: Pick<Connection, "query">,
): Pick<TradeDocumentRepository, "tradeOrderListSummary"> {
  return {
    async tradeOrderListSummary(company, filter) {
      const statement = tradeOrderListSummaryStatement(company, filter);
      return (await db.query(statement.sql, statement.values)).map(summaryRow);
    },
  };
}
